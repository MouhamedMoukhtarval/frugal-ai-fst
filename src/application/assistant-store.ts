import {
  addAnswer,
  addSync,
  answerFootprint,
  emptyTotals,
  type AnswerFootprint,
  type FootprintTotals,
} from '../domain/footprint.ts';
import { KnowledgeBase, type Topic } from '../domain/knowledge-base.ts';
import { emptyPerf, timeStats, type PerfState, type RuntimeSnapshot } from '../domain/measures.ts';
import type { Contrast, Preferences, TextSize } from '../domain/preferences.ts';
import { composeShare, type ShareDraft } from '../domain/share.ts';
import { canSpeak, speechText, splitForSpeech, type VoiceMap } from '../domain/speech.ts';
import type {
  ConnectivityMonitor,
  KnowledgeCache,
  KnowledgeRemote,
  PreferencesRepository,
  RetrieverFactory,
  RuntimeMetrics,
  ShareTarget,
  SpeechSynthesizer,
  StatsRepository,
} from '../domain/ports.ts';
import { LANGS, type Answer, type ExampleQuestion, type KnowledgePack, type Lang } from '../domain/types.ts';
import { AskQuestion } from './ask-question.ts';
import { SyncKnowledge, type SyncReport } from './sync-knowledge.ts';

export type Status = 'loading' | 'ready' | 'error';

export interface Turn {
  id: number;
  question: string;
  answer: Answer;
  /** Receipt for searched answers (absent when a topic was opened directly). */
  footprint: AnswerFootprint | null;
}

/** Content update status, shown under the question box. */
export interface SyncInfo {
  phase: 'idle' | 'checking' | 'done' | 'failed' | 'offline';
  report: SyncReport | null;
  /** Documents available on this device. */
  docCount: number;
}

export interface AssistantState {
  status: Status;
  /** Technical detail of the last load failure (the UI shows its own message). */
  errorDetail: string | null;
  lang: Lang;
  online: boolean;
  /** True once both the app (service worker) and the documents are stored on the device. */
  offlineReady: boolean;
  topics: Topic[];
  /** Suggested questions for the empty state (wayfinders). */
  examples: ExampleQuestion[];
  turns: Turn[];
  /** True while a question is being answered. */
  busy: boolean;
  sync: SyncInfo;
  /** Running totals for the savings panel. */
  footprint: FootprintTotals;
  /** Display choices (text size, contrast, language). */
  prefs: Preferences;
  /** Read-aloud: voices on this device and the turn being read. */
  speech: SpeechState;
  /** Live measurements for the "Mesures" panel. */
  perf: PerfState;
}

export interface SpeechState {
  voices: VoiceMap;
  speakingTurn: number | null;
}

export interface AssistantDeps {
  remote: KnowledgeRemote;
  cache: KnowledgeCache;
  createRetriever: RetrieverFactory;
  connectivity: ConnectivityMonitor;
  stats: StatsRepository;
  preferences: PreferencesRepository;
  /** Absent when the browser cannot speak: the listen button is then never shown. */
  speech?: SpeechSynthesizer | null;
  /** System share sheet and clipboard; absent in tests or when unsupported. */
  share?: ShareTarget | null;
  /** Timers and browser readings; absent in unit tests. */
  metrics?: RuntimeMetrics | null;
}

/** Searches run by the on-device speed test. */
export const BENCHMARK_RUNS = 200;

export type ShareChannel = 'native' | 'copy';

type Listener = (state: AssistantState) => void;

/** Application state + actions. The UI subscribes and renders (Observer). */
export class AssistantStore {
  readonly #deps: AssistantDeps;
  readonly #sync: SyncKnowledge;
  readonly #listeners = new Set<Listener>();
  #state: AssistantState;
  #kb: KnowledgeBase | null = null;
  #ask: AskQuestion | null = null;
  /** The museum room the visitor is in (host `room` attribute); null = whole museum. */
  #room: string | null = null;
  #nextTurnId = 1;
  #appCached = false;
  #syncing: Promise<void> | null = null;

  /** `detectedLang` is used unless the user picked a language before. */
  constructor(deps: AssistantDeps, detectedLang: Lang) {
    this.#deps = deps;
    const prefs = deps.preferences.load();
    const lang = prefs.lang ?? detectedLang;
    this.#sync = new SyncKnowledge(deps.remote, deps.cache);
    this.#state = {
      status: 'loading',
      errorDetail: null,
      lang,
      online: deps.connectivity.isOnline(),
      offlineReady: false,
      topics: [],
      examples: [],
      turns: [],
      busy: false,
      sync: { phase: 'idle', report: null, docCount: 0 },
      footprint: deps.stats.load() ?? emptyTotals(new Date()),
      prefs,
      speech: { voices: deps.speech?.voices() ?? {}, speakingTurn: null },
      perf: emptyPerf(),
    };
    deps.speech?.onVoicesChanged(() => this.#setSpeech({ voices: deps.speech?.voices() ?? {} }));
    deps.connectivity.subscribe((online) => {
      this.#set({ online });
      // Connection is back: fetch whatever changed meanwhile.
      if (online && this.#kb) void this.syncNow();
      if (!online && this.#kb) this.#setSync({ phase: 'offline' });
    });
  }

  get state(): AssistantState {
    return this.#state;
  }

  subscribe(listener: Listener): () => void {
    this.#listeners.add(listener);
    listener(this.#state);
    return () => this.#listeners.delete(listener);
  }

  /** Start from the device's documents, then update them if online. */
  async init(): Promise<void> {
    this.#set({ status: 'loading', errorDetail: null });
    try {
      const local = await this.#sync.loadLocal();
      if (local) this.#apply(local);
    } catch {
      // Storage unavailable (e.g. blocked by the browser): continue online only.
    }

    if (this.#deps.connectivity.isOnline()) {
      await this.syncNow();
    } else if (this.#kb) {
      this.#setSync({ phase: 'offline' });
    } else {
      this.#set({ status: 'error', errorDetail: 'offline and no documents stored on this device yet' });
    }
  }

  /** Download new or changed documents. Concurrent calls share one run. */
  syncNow(): Promise<void> {
    this.#syncing ??= this.#runSync().finally(() => {
      this.#syncing = null;
    });
    return this.#syncing;
  }

  async #runSync(): Promise<void> {
    this.#setSync({ phase: 'checking' });
    try {
      const { pack, report } = await this.#sync.update();
      if (report.changed || !this.#kb) this.#apply(pack);
      this.#setSync({ phase: 'done', report, docCount: pack.docCount });
      this.#setPerf({ bytesReceived: this.#state.perf.bytesReceived + report.bytesDownloaded });
      this.#record(addSync(this.#state.footprint, report.bytesDownloaded, report.bytesTotal));
    } catch (error) {
      if (this.#kb) {
        // Keep answering from the stored documents.
        this.#setSync({ phase: this.#state.online ? 'failed' : 'offline' });
      } else {
        this.#set({
          status: 'error',
          errorDetail: error instanceof Error ? error.message : String(error),
        });
      }
    }
  }

  async ask(question: string): Promise<void> {
    const text = question.trim();
    if (!text || !this.#ask || this.#state.busy) return;
    this.stopListening(); // a new question interrupts the reading
    this.#set({ busy: true });
    try {
      const metrics = this.#deps.metrics;
      const start = metrics?.now() ?? 0;
      const answer = await this.#ask.execute(text, this.#state.lang, this.#room);
      if (metrics) {
        // Proof, not a claim: count every request that started while answering.
        const requests = metrics.requestsBetween(start, metrics.now());
        this.#setPerf({
          answerMs: [...this.#state.perf.answerMs, answer.elapsedMs],
          requestsDuringAnswers: this.#state.perf.requestsDuringAnswers + requests,
        });
      }
      const shown = [answer.best, ...(answer.more ?? [])].map((c) => c?.text ?? '').join('\n\n');
      const footprint = answerFootprint(text, shown, answer.elapsedMs);
      this.#addTurn(text, answer, footprint);
      this.#record(addAnswer(this.#state.footprint, footprint));
    } finally {
      this.#set({ busy: false });
    }
  }

  /**
   * Show a whole document (topic chip, "see also" chip, or an exhibit opened
   * by the host or a QR code). False when no document has this id.
   */
  openDoc(docId: string): boolean {
    const [best, ...more] = this.#kb?.chunks(docId) ?? [];
    if (!best) return false;
    this.stopListening();
    this.#addTurn(best.title, {
      kind: 'answer',
      best,
      ...(more.length ? { more } : {}),
      related: [],
      confidence: 1,
      elapsedMs: 0,
    }, null);
    return true;
  }

  /** Scope questions to a museum room (null: the whole museum). */
  setRoom(room: string | null): void {
    this.#room = room?.trim() || null;
  }

  /** Resolves true once documents are loaded, false if loading failed. */
  ready(): Promise<boolean> {
    return new Promise((resolve) => {
      let done = false;
      let unsubscribe: (() => void) | null = null;
      const finish = (ok: boolean) => {
        done = true;
        unsubscribe?.();
        resolve(ok);
      };
      unsubscribe = this.subscribe((state) => {
        if (done) return;
        if (this.#kb) finish(true);
        else if (state.status === 'error') finish(false);
      });
      if (done) unsubscribe();
    });
  }

  /**
   * Speed test on this device: the real search engine answers the example
   * questions and topic titles of every language, BENCHMARK_RUNS times in all.
   * The conversation is not touched.
   */
  async benchmark(runs = BENCHMARK_RUNS): Promise<void> {
    const kb = this.#kb;
    const ask = this.#ask;
    if (!kb || !ask || this.#state.perf.benchmarking) return;
    const queries = LANGS.flatMap((lang) => [
      ...kb.examples(lang, 10).map((e) => ({ text: e.question, lang })),
      ...kb.topics(lang).map((topic) => ({ text: topic.title, lang })),
    ]);
    if (!queries.length) return;
    this.#setPerf({ benchmarking: true });
    const times: number[] = [];
    try {
      for (let i = 0; i < runs; i++) {
        const query = queries[i % queries.length];
        times.push((await ask.execute(query.text, query.lang)).elapsedMs);
        // Let the page breathe on slow phones.
        if (i % 25 === 24) await new Promise((resolve) => setTimeout(resolve, 0));
      }
    } finally {
      this.#setPerf({ benchmarking: false, benchmark: timeStats(times) });
    }
  }

  /** Readings that are only taken when the panel opens (storage, memory, device). */
  async runtimeSnapshot(): Promise<RuntimeSnapshot | null> {
    return (await this.#deps.metrics?.snapshot()) ?? null;
  }

  /** Read a turn's answer aloud with a device voice. */
  listen(turnId: number): void {
    const speech = this.#deps.speech;
    const answer = this.#state.turns.find((turn) => turn.id === turnId)?.answer;
    const best = answer?.best;
    if (!speech || !best || !canSpeak(this.#state.speech.voices, best.lang, this.#state.online)) return;
    this.#setSpeech({ speakingTurn: turnId });
    // Everything shown is read: the passage, then the other sections (title said once).
    const parts = [best, ...(answer.more ?? []).map((c) => ({ ...c, title: '' }))].flatMap((c) =>
      splitForSpeech(speechText(c)),
    );
    speech.speak(parts, best.lang, () => {
      if (this.#state.speech.speakingTurn === turnId) this.#setSpeech({ speakingTurn: null });
    });
  }

  /** The answer of a turn as a message that costs as few SMS as possible. */
  shareDraft(turnId: number): ShareDraft | null {
    const best = this.#state.turns.find((turn) => turn.id === turnId)?.answer.best;
    return best ? composeShare(best) : null;
  }

  /** Copy any text (e.g. the measurement report) to the clipboard. */
  async copyText(text: string): Promise<boolean> {
    return (await this.#deps.share?.copy(text)) ?? false;
  }

    canShareNative(): boolean {
    return this.#deps.share?.canShareNative() ?? false;
  }

  /** Resolves true when the text was handed over (shared or copied). */
  async share(turnId: number, channel: ShareChannel): Promise<boolean> {
    const target = this.#deps.share;
    const draft = this.shareDraft(turnId);
    if (!target || !draft) return false;
    const title = this.#state.turns.find((turn) => turn.id === turnId)?.answer.best?.title ?? '';
    return channel === 'native' ? target.shareNative(draft.text, title) : target.copy(draft.text);
  }

  stopListening(): void {
    if (this.#state.speech.speakingTurn === null) return;
    this.#deps.speech?.stop();
    this.#setSpeech({ speakingTurn: null });
  }

  setLang(lang: Lang): void {
    this.#savePrefs({ lang });
    this.#set({ lang, ...this.#forLang(lang) });
  }

  setTextSize(textSize: TextSize): void {
    this.#savePrefs({ textSize });
  }

  /** `null` follows the device's contrast setting. */
  setContrast(contrast: Contrast | null): void {
    this.#savePrefs({ contrast });
  }

  #savePrefs(patch: Partial<Preferences>): void {
    const prefs = { ...this.#state.prefs, ...patch };
    this.#deps.preferences.save(prefs);
    this.#set({ prefs });
  }

  /** Called when the service worker has cached the app shell. */
  setOfflineReady(appCached: boolean): void {
    this.#appCached = appCached;
    this.#set({ offlineReady: this.#appCached && !!this.#kb });
  }

  /** Swap in a new pack: rebuild the index, keep the conversation. */
  #apply(pack: KnowledgePack): void {
    const metrics = this.#deps.metrics;
    const start = metrics?.now() ?? 0;
    this.#kb = new KnowledgeBase(pack);
    this.#ask = new AskQuestion(this.#deps.createRetriever(pack), { dialect: pack.dialect, synonyms: pack.synonyms });
    if (metrics) {
      const now = metrics.now();
      this.#setPerf({
        indexMs: now - start,
        readyMs: this.#state.perf.readyMs ?? now,
        docBytes: new TextEncoder().encode(JSON.stringify(pack.chunks)).length,
      });
    }
    this.#set({
      status: 'ready',
      errorDetail: null,
      offlineReady: this.#appCached,
      ...this.#forLang(this.#state.lang),
      sync: { ...this.#state.sync, docCount: pack.docCount },
    });
  }

  #forLang(lang: Lang): Pick<AssistantState, 'topics' | 'examples'> {
    return this.#kb
      ? { topics: this.#kb.topics(lang), examples: this.#kb.examples(lang) }
      : { topics: [], examples: [] };
  }

  #setPerf(patch: Partial<PerfState>): void {
    this.#set({ perf: { ...this.#state.perf, ...patch } });
  }

  #setSpeech(patch: Partial<SpeechState>): void {
    this.#set({ speech: { ...this.#state.speech, ...patch } });
  }

  #setSync(patch: Partial<SyncInfo>): void {
    this.#set({ sync: { ...this.#state.sync, ...patch } });
  }

  #record(footprint: FootprintTotals): void {
    this.#deps.stats.save(footprint);
    this.#set({ footprint });
  }

  #addTurn(question: string, answer: Answer, footprint: AnswerFootprint | null): void {
    const turn: Turn = { id: this.#nextTurnId++, question, answer, footprint };
    this.#set({ turns: [...this.#state.turns, turn] });
  }

  #set(patch: Partial<AssistantState>): void {
    this.#state = { ...this.#state, ...patch };
    for (const listener of this.#listeners) listener(this.#state);
  }
}
