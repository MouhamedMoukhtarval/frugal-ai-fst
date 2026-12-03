import { KnowledgeBase, type Topic } from '../domain/knowledge-base.ts';
import type { ConnectivityMonitor, KnowledgeSource, RetrieverFactory } from '../domain/ports.ts';
import type { Answer, ExampleQuestion, Lang } from '../domain/types.ts';
import { AskQuestion } from './ask-question.ts';

export type Status = 'loading' | 'ready' | 'error';

export interface Turn {
  id: number;
  question: string;
  answer: Answer;
}

export interface AssistantState {
  status: Status;
  /** Technical detail of the last load failure (the UI shows its own message). */
  errorDetail: string | null;
  lang: Lang;
  online: boolean;
  /** True once the service worker has cached the app for offline use. */
  offlineReady: boolean;
  topics: Topic[];
  /** Suggested questions for the empty state (wayfinders). */
  examples: ExampleQuestion[];
  turns: Turn[];
  /** True while a question is being answered. */
  busy: boolean;
}

export interface AssistantDeps {
  source: KnowledgeSource;
  createRetriever: RetrieverFactory;
  connectivity: ConnectivityMonitor;
}

type Listener = (state: AssistantState) => void;

/** Application state + actions. The UI subscribes and renders (Observer). */
export class AssistantStore {
  readonly #deps: AssistantDeps;
  readonly #listeners = new Set<Listener>();
  #state: AssistantState;
  #kb: KnowledgeBase | null = null;
  #ask: AskQuestion | null = null;
  #nextTurnId = 1;

  constructor(deps: AssistantDeps, lang: Lang) {
    this.#deps = deps;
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
    };
    deps.connectivity.subscribe((online) => this.#set({ online }));
  }

  get state(): AssistantState {
    return this.#state;
  }

  subscribe(listener: Listener): () => void {
    this.#listeners.add(listener);
    listener(this.#state);
    return () => this.#listeners.delete(listener);
  }

  async init(): Promise<void> {
    this.#set({ status: 'loading', errorDetail: null });
    try {
      const pack = await this.#deps.source.load();
      this.#kb = new KnowledgeBase(pack);
      this.#ask = new AskQuestion(this.#deps.createRetriever(pack));
      this.#set({ status: 'ready', ...this.#forLang(this.#state.lang) });
    } catch (error) {
      this.#set({
        status: 'error',
        errorDetail: error instanceof Error ? error.message : String(error),
      });
    }
  }

  async ask(question: string): Promise<void> {
    const text = question.trim();
    if (!text || !this.#ask || this.#state.busy) return;
    this.#set({ busy: true });
    try {
      const answer = await this.#ask.execute(text, this.#state.lang);
      this.#addTurn(text, answer);
    } finally {
      this.#set({ busy: false });
    }
  }

  /** Show a document directly (topic or "see also" chip). */
  openDoc(docId: string): void {
    const chunk = this.#kb?.firstChunk(docId);
    if (!chunk) return;
    this.#addTurn(chunk.title, {
      kind: 'answer',
      best: chunk,
      related: [],
      confidence: 1,
      elapsedMs: 0,
    });
  }

  setLang(lang: Lang): void {
    this.#set({ lang, ...this.#forLang(lang) });
  }

  #forLang(lang: Lang): Pick<AssistantState, 'topics' | 'examples'> {
    return this.#kb
      ? { topics: this.#kb.topics(lang), examples: this.#kb.examples(lang) }
      : { topics: [], examples: [] };
  }

  setOfflineReady(offlineReady: boolean): void {
    this.#set({ offlineReady });
  }

  #addTurn(question: string, answer: Answer): void {
    const turn: Turn = { id: this.#nextTurnId++, question, answer };
    this.#set({ turns: [...this.#state.turns, turn] });
  }

  #set(patch: Partial<AssistantState>): void {
    this.#state = { ...this.#state, ...patch };
    for (const listener of this.#listeners) listener(this.#state);
  }
}
