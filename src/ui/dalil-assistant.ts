import { imaginedLabel } from '../domain/museum.ts';
import { BENCHMARK_RUNS, type AssistantState, type AssistantStore, type Turn } from '../application/assistant-store.ts';
import { measurementReport, type RuntimeSnapshot } from '../domain/measures.ts';
import { canSpeak } from '../domain/speech.ts';
import { constellation, litStars, STARS } from './constellation.ts';
import { isLang, LANGS, type AnswerKind, type Chunk, type Lang } from '../domain/types.ts';
import styles from './assistant.css?inline';
import { h, icon, keepTogether, logo } from './dom.ts';
import { dirOf, formatCount, formatSize, STRINGS, type Strings } from './i18n.ts';
import { displayPanel } from './display-panel.ts';
import { answerReceipt, closeButton, savingsTicket } from './receipt.ts';
import { measuresPanel, sheetTabs } from './measures-panel.ts';
import { sharePanel } from './share-panel.ts';
import tokens from './tokens.css?inline';

export type Sky = 'dawn' | 'day' | 'dusk' | 'night';
const SKIES: readonly Sky[] = ['dawn', 'day', 'dusk', 'night'];

/** The scenery follows the device's clock: 5–8 h dawn, 8–17 h day, 17–20 h dusk, else night. */
export function skyAt(hour: number): Sky {
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

/** Longest question accepted; the counter appears from 80 % of it. */
const MAX_QUESTION = 300;
const COUNTER_FROM = 0.8;
const COUNTER_WARN = 0.95;

type StatusKey = 'online-ready' | 'online-preparing' | 'offline-ready' | 'offline-not-ready';

function statusKey(state: AssistantState): StatusKey {
  if (state.online) return state.offlineReady ? 'online-ready' : 'online-preparing';
  return state.offlineReady ? 'offline-ready' : 'offline-not-ready';
}

const STATUS_TEXT: Record<StatusKey, keyof Strings> = {
  'online-ready': 'statusOnlineReady',
  'online-preparing': 'statusOnlinePreparing',
  'offline-ready': 'statusOfflineReady',
  'offline-not-ready': 'statusOfflineNotReady',
};

interface DocLink {
  docId: string;
  title: string;
  lang: Lang;
}

/**
 * <dalil-assistant>: presentation only. It renders the store's state and
 * forwards user actions to the store; it holds no business logic.
 */
export class DalilAssistant extends HTMLElement {
  #store: AssistantStore | null = null;
  #unsubscribe: (() => void) | null = null;
  readonly #root: ShadowRoot;

  // Persistent parts of the shell.
  readonly #tagline = h('span', { class: 'tagline' });
  readonly #status = h('p', { class: 'status', role: 'status' });
  readonly #langs = h('div', { class: 'langs', role: 'group' });
  readonly #log = h('main', { class: 'log' });
  readonly #column = h('div', { class: 'column' });
  /** One short spoken message per answer, instead of re-reading the whole log. */
  readonly #announcer = h('p', { class: 'visually-hidden', role: 'status', 'aria-live': 'polite' });
  readonly #contrastQuery = matchMedia('(prefers-contrast: more)');
  readonly #label = h('label', { class: 'visually-hidden', for: 'dl-question' });
  /** Grows with the question; Enter sends, Shift+Enter adds a line. */
  readonly #input = h('textarea', {
    id: 'dl-question',
    rows: '1',
    // Follows what is typed: French in the Arabic interface stays left-to-right.
    dir: 'auto',
    autocomplete: 'off',
    enterkeyhint: 'send',
    maxlength: String(MAX_QUESTION),
    'aria-describedby': 'dl-counter',
    oninput: () => this.#onInput(),
    onkeydown: (e: Event) => this.#onInputKey(e as KeyboardEvent),
  });
  /** Shown only near the limit, so it never distracts from short questions. */
  readonly #counter = h('span', { class: 'counter', id: 'dl-counter', hidden: '' });
  readonly #submit = h('button', { class: 'send', type: 'submit' }, icon('send'));
  readonly #privacy = h('span', {});
  readonly #syncLine = h('span', { class: 'sync' });
  readonly #hint = h('p', { class: 'hint' }, this.#privacy, ' ', this.#syncLine);
  /** One quiet header tool: settings (text size, contrast, savings and measurements). */
  readonly #displayButton = h(
    'button',
    { class: 'icon-button', type: 'button', 'aria-haspopup': 'dialog', onclick: () => this.#openDisplay() },
    icon('settings'),
  );
  readonly #dialog = h('dialog', { class: 'sheet' });
  readonly #composer = h('section', { class: 'composer' });
  readonly #prompt = h(
    'form',
    { class: 'prompt', onsubmit: (e: Event) => this.#onSubmit(e) },
    this.#label,
    this.#input,
    this.#counter,
    this.#submit,
  );
  /**
   * The question box with its status and privacy lines. On the home screen it
   * sits under the title, at the center of attention; once a conversation
   * starts it moves to the bottom bar.
   */
  readonly #dock = h('div', { class: 'column dock' });
  readonly #bar = h('header', { class: 'bar' });
  /** The header and question bar float over the log: keep its padding equal to their height. */
  readonly #resize = new ResizeObserver(() => {
    this.#log.style.setProperty('--dl-bar-h', `${this.#bar.offsetHeight}px`);
    this.#log.style.setProperty('--dl-composer-h', `${this.#composer.offsetHeight}px`);
  });
  readonly #brandHeading = h(
    'div',
    { class: 'brand-name', role: 'heading' },
    h('span', { class: 'brand-latin', lang: 'fr' }, 'Dalil'),
    h('span', { class: 'brand-ar', lang: 'ar', dir: 'rtl' }, 'دليل'),
  );
  #readyAnnounced = false;
  /** Which view the receipt sheet shows, and the readings taken when it opened. */
  #sheetView: 'savings' | 'measures' | null = null;
  #snapshot: RuntimeSnapshot | null = null;
  /** Listen buttons by turn id, updated in place (turns are appended, not redrawn). */
  readonly #listenButtons = new Map<number, { button: HTMLButtonElement; chunk: Chunk }>();

  /**
   * Set by the embed build: creates a store for any <dalil-assistant> that
   * appears on the page (including ones a framework adds later).
   */
  static storeFactory: ((element: DalilAssistant) => AssistantStore) | null = null;
  #state: AssistantState | null = null;

  // What the log currently shows, to append turns instead of redrawing.
  #view: { kind: string; lang: Lang | null; turns: number } = { kind: '', lang: null, turns: 0 };

  constructor() {
    super();
    this.#root = this.attachShadow({ mode: 'open' });
    this.#log.append(this.#column);
    this.#root.append(
      h('style', {}, `${tokens}\n${styles}`),
      h(
        'div',
        { class: 'shell' },
        // Reading and tab order: header, conversation, question box. CSS stacks them.
        this.#bar,
        this.#log,
        this.#composer,
      ),
    );
    this.#bar.append(
      h(
        'div',
        { class: 'brand' },
        logo('logo'),
        h('div', { class: 'brand-words' }, this.#brandHeading, this.#tagline),
      ),
      this.#langs,
      h('div', { class: 'tools' }, this.#displayButton),
    );
    this.#dock.append(this.#prompt, h('div', { class: 'dock-meta' }, this.#status, this.#hint));
    this.#composer.append(this.#dock);
    this.#setupDialog();
  }

  #setupDialog(): void {
    // Click on the backdrop closes the dialog (Esc is handled natively).
    this.#dialog.addEventListener('click', (e) => {
      if (e.target === this.#dialog) this.#dialog.close();
    });
    this.#dialog.addEventListener('close', () => (this.#sheetView = null));
    this.#log.append(this.#announcer);
    this.#root.append(this.#dialog);
  }

  /**
   * "/" puts the cursor in the question box, unless the user is typing
   * elsewhere. Opt-in with the `shortcut` attribute, so a host app keeps its own keys.
   */
  readonly #onKeydown = (event: KeyboardEvent): void => {
    if (!this.hasAttribute('shortcut')) return;
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || this.#dialog.open) return;
    const target = event.composedPath()[0] as HTMLElement | undefined;
    if (target?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    event.preventDefault();
    this.#input.focus();
  };

  /** A `sky` attribute (dawn | day | dusk | night) fixes the scenery, e.g. for a demo. */
  readonly #updateSky = (): void => {
    const fixed = this.getAttribute('sky') as Sky | null;
    this.dataset.sky = fixed && SKIES.includes(fixed) ? fixed : skyAt(new Date().getHours());
  };

  readonly #onContrastChange = (): void => {
    if (this.#state) this.#render(this.#state);
  };

  /** Keyboard users keep working in the question box; touch users do not get the keyboard popping up. */
  #refocusAfter(event: Event): void {
    if ((event as MouseEvent).detail === 0) this.#input.focus();
  }

  /** The connected store (read-only for hosts and diagnostics: state, measurements). */
  get store(): AssistantStore | null {
    return this.#store;
  }

  set store(store: AssistantStore) {
    this.#unsubscribe?.();
    this.#store = store;
    store.setRoom(this.getAttribute('room'));
    this.#followHostLang();
    if (this.isConnected) this.#unsubscribe = store.subscribe((s) => this.#render(s));
  }

  /** Ask a question from the host app (e.g. a "Ask Dalil" button elsewhere on the page). */
  ask(question: string): Promise<void> {
    return this.#store?.ask(question) ?? Promise.resolve();
  }

  /**
   * Open an exhibit card (whole document) from the host app or a QR code.
   * Waits for the documents; resolves false if they could not load or no
   * document has this id.
   */
  async show(docId: string): Promise<boolean> {
    const store = this.#store;
    if (!store || !(await store.ready())) return false;
    return store.openDoc(docId);
  }

  /** Heading level relative to the `heading-level` attribute (default 1: Dalil is the page title). */
  #level(offset: number): string {
    const base = Number(this.getAttribute('heading-level'));
    return String(Math.min(6, (base >= 1 && base <= 5 ? base : 1) + offset));
  }

  #emit(name: string, detail: unknown): void {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }

  /** `sky` can change at any time (host app, or ?sky= in the standalone demo). */
  static get observedAttributes(): string[] {
    return ['sky', 'room', 'lang'];
  }

  attributeChangedCallback(name: string): void {
    if (name === 'sky' && this.isConnected) this.#updateSky();
    if (name === 'room') this.#store?.setRoom(this.getAttribute('room'));
    if (name === 'lang') this.#followHostLang();
  }

  /**
   * A host that sets `lang` (e.g. the museum's language switch) leads; the
   * element also writes `lang` itself when the visitor picks a language
   * inside Dalil, which is then already the store's language (no loop).
   */
  #followHostLang(): void {
    const base = this.getAttribute('lang')?.slice(0, 2).toLowerCase();
    if (this.#store && isLang(base) && base !== this.#store.state.lang) this.#store.setLang(base);
  }

  connectedCallback(): void {
    if (!this.#store && DalilAssistant.storeFactory) this.store = DalilAssistant.storeFactory(this);
    if (this.#store && !this.#unsubscribe) {
      this.#unsubscribe = this.#store.subscribe((s) => this.#render(s));
    }
    document.addEventListener('keydown', this.#onKeydown);
    document.addEventListener('visibilitychange', this.#updateSky);
    this.#updateSky();
    this.#resize.observe(this.#bar);
    this.#resize.observe(this.#composer);
    this.#contrastQuery.addEventListener('change', this.#onContrastChange);
  }

  disconnectedCallback(): void {
    this.#store?.stopListening();
    this.#unsubscribe?.();
    this.#unsubscribe = null;
    document.removeEventListener('keydown', this.#onKeydown);
    document.removeEventListener('visibilitychange', this.#updateSky);
    this.#resize.disconnect();
    this.#contrastQuery.removeEventListener('change', this.#onContrastChange);
  }

  #onSubmit(event: Event): void {
    event.preventDefault();
    const question = this.#input.value;
    if (!question.trim()) return;
    this.#input.value = '';
    this.#onInput();
    void this.#store?.ask(question);
  }

  #onInputKey(event: KeyboardEvent): void {
    // Keep Enter for input methods that are composing a word (Arabic, Chinese, ...).
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    this.#prompt.requestSubmit();
  }

  /** Fit the box to the text (CSS caps it at a few lines) and update the counter. */
  #onInput(): void {
    const input = this.#input;
    input.style.blockSize = 'auto';
    input.style.blockSize = `${input.scrollHeight}px`;
    this.#prompt.dataset.multiline = String(input.value.includes('\n') || input.offsetHeight > this.#submit.offsetHeight + 4);

    const length = input.value.length;
    const t = STRINGS[this.#state?.lang ?? 'fr'];
    this.#counter.hidden = length < MAX_QUESTION * COUNTER_FROM;
    this.#counter.dataset.warn = String(length >= MAX_QUESTION * COUNTER_WARN);
    // Short on screen, a full sentence for screen readers (the field's description).
    this.#counter.replaceChildren(
      h('span', { 'aria-hidden': 'true' }, `${formatCount(length, this.#state?.lang ?? 'fr')}/${formatCount(MAX_QUESTION, this.#state?.lang ?? 'fr')}`),
      h('span', { class: 'visually-hidden' }, t.charCount(length, MAX_QUESTION)),
    );
  }

  #render(state: AssistantState): void {
    this.#state = state;
    const t = STRINGS[state.lang];
    this.lang = state.lang;
    this.dir = dirOf(state.lang);
    this.dataset.textSize = state.prefs.textSize;
    this.dataset.contrast = state.prefs.contrast ?? (this.#contrastQuery.matches ? 'high' : 'standard');

    this.#brandHeading.setAttribute('aria-level', this.#level(0));
    if (state.status === 'ready' && !this.#readyAnnounced) {
      this.#readyAnnounced = true;
      this.#emit('dalil:ready', { lang: state.lang, docCount: state.sync.docCount });
    }
    this.#tagline.textContent = t.tagline;
    const key = statusKey(state);
    this.#status.dataset.state = key;
    this.#status.replaceChildren(
      h('span', { class: 'dot', 'aria-hidden': 'true' }),
      h('span', {}, t[STATUS_TEXT[key]] as string),
    );
    this.#renderLangs(state.lang, t);
    this.#displayButton.setAttribute('aria-label', t.displayOpen);
    this.#displayButton.title = t.displayOpen;

    this.#label.textContent = t.askLabel;
    this.#composer.setAttribute('aria-label', t.askLabel);
    this.#input.placeholder = t.askPlaceholder;
    this.#input.disabled = state.status !== 'ready';
    this.#submit.setAttribute('aria-label', state.busy ? t.searching : t.askButton);
    this.#submit.title = t.askButton;
    this.#submit.disabled = state.status !== 'ready' || state.busy;
    this.#privacy.textContent = t.privacyHint;
    this.#syncLine.textContent = this.#syncText(state, t);
    this.#syncLine.dataset.phase = state.sync.phase;

    this.#renderLog(state, t);
    this.#syncListenButtons(state, t);
    // Live while the test runs or answers arrive.
    if (this.#dialog.open && this.#sheetView === 'measures') this.#renderMeasures(state);
  }

  /** Show a listen button only when a voice can read that answer now; reflect what is playing. */
  #syncListenButtons(state: AssistantState, t: Strings): void {
    for (const [turnId, { button, chunk }] of this.#listenButtons) {
      if (!button.isConnected) {
        this.#listenButtons.delete(turnId);
        continue;
      }
      const speaking = state.speech.speakingTurn === turnId;
      button.hidden = !canSpeak(state.speech.voices, chunk.lang, state.online);
      if (button.dataset.speaking === String(speaking) && button.dataset.lang === state.lang) continue;
      button.dataset.speaking = String(speaking);
      button.dataset.lang = state.lang;
      button.setAttribute('aria-label', speaking ? t.listenStopLabel(chunk.title) : t.listenLabel(chunk.title));
      button.replaceChildren(
        speaking
          ? h(
              'span',
              { class: 'sound-bars', 'aria-hidden': 'true' },
              h('span', {}),
              h('span', {}),
              h('span', {}),
            )
          : icon('speaker'),
        h('span', {}, speaking ? t.listenStop : t.listen),
      );
    }
  }

  #listenButton(turnId: number, chunk: Chunk): HTMLButtonElement {
    const button = h('button', {
      class: 'answer-action listen',
      type: 'button',
      hidden: '',
      onclick: () => {
        const store = this.#store;
        if (!store) return;
        if (store.state.speech.speakingTurn === turnId) store.stopListening();
        else store.listen(turnId);
      },
    });
    this.#listenButtons.set(turnId, { button, chunk });
    return button;
  }

  /** One line on content freshness: what was checked and what it cost. */
  #syncText({ sync, lang }: AssistantState, t: Strings): string {
    const { phase, report, docCount } = sync;
    switch (phase) {
      case 'checking':
        return t.syncChecking;
      case 'failed':
        return t.syncFailed;
      case 'offline':
        return t.syncOffline(docCount);
      case 'done':
        if (!report || !report.changed || (report.fetched === 0 && report.removed === 0)) {
          return t.syncUpToDate(docCount);
        }
        if (report.fetched === report.docCount) return t.syncFirst(docCount, formatSize(report.bytesTotal, lang));
        return t.syncUpdated(
          report.fetched + report.removed,
          formatSize(report.bytesDownloaded, lang),
          formatSize(report.bytesTotal, lang),
        );
      default:
        return '';
    }
  }

  #renderLangs(current: Lang, t: Strings): void {
    this.#langs.setAttribute('aria-label', t.langGroup);
    this.#langs.replaceChildren(
      ...LANGS.map((lang) =>
        h(
          'button',
          {
            class: 'lang',
            type: 'button',
            lang,
            'aria-pressed': String(lang === current),
            onclick: () => this.#store?.setLang(lang),
          },
          h('span', {}, STRINGS[lang].langShort),
          h('span', { class: 'visually-hidden' }, ` ${STRINGS[lang].langName}`),
        ),
      ),
    );
  }

  #renderLog(state: AssistantState, t: Strings): void {
    const kind = state.status !== 'ready' ? state.status : state.turns.length ? 'turns' : 'empty';
    const sameView = this.#view.kind === kind && this.#view.lang === state.lang;
    // Before the log is redrawn: the home screen holds the question box, and removing it would drop focus.
    const dockFocused = this.#dock.contains(this.#root.activeElement);
    if (kind !== 'empty' && this.#dock.parentElement !== this.#composer) this.#composer.append(this.#dock);

    if (kind === 'turns' && sameView) {
      // Append only new turns so earlier answers are not re-animated.
      const fresh = state.turns.slice(this.#view.turns);
      for (const turn of fresh) this.#column.append(this.#renderTurn(turn, state, t));
      const last = this.#column.lastElementChild as HTMLElement | null;
      // Scroll the log only (scrollIntoView would also scroll the host page).
      // The header floats over the log: stop just below it.
      if (fresh.length && last) this.#log.scrollTop = last.offsetTop - this.#bar.offsetHeight - 16; // 16px = --dl-space-4
    } else if (!sameView || kind === 'empty') {
      this.#column.replaceChildren(...this.#renderView(kind, state, t));
    }
    this.#placeDock(kind === 'empty', dockFocused);
    const latest = state.turns.at(-1);
    if (kind === 'turns' && latest && state.turns.length > this.#view.turns) this.#announce(latest, t);
    this.#view = { kind, lang: state.lang, turns: state.turns.length };
  }

  /** Home screen: the question box under the title. Conversation: in the bottom bar. Focus follows it. */
  #placeDock(home: boolean, hadFocus: boolean): void {
    const target = home ? this.#column.querySelector('.dock-slot') : this.#composer;
    this.#composer.hidden = home;
    if (target && this.#dock.parentElement !== target) target.append(this.#dock);
    if (hadFocus && !this.#dock.contains(this.#root.activeElement)) this.#input.focus();
  }

  #announce({ answer, question }: Turn, t: Strings): void {
    this.#emit('dalil:answer', {
      question,
      kind: answer.kind,
      docId: answer.best?.docId ?? null,
      title: answer.best?.title ?? null,
      source: answer.best?.source ?? null,
      confidence: answer.confidence,
      // Museum fields of the exhibit shown, so the host can highlight it.
      exhibit: answer.best
        ? { id: answer.best.docId, room: answer.best.room ?? null, kind: answer.best.kind ?? 'guide', year: answer.best.year ?? null }
        : null,
      otherRoom: answer.otherRoom ?? null,
    });
    const message =
      answer.kind === 'answer' && answer.best
        ? t.announceAnswer(answer.best.title)
        : answer.kind === 'partial' && answer.best
          ? t.announcePartial(answer.best.title)
          : t.announceUnknown;
    // Clear first so the same message is announced again for a repeated question.
    this.#announcer.textContent = '';
    setTimeout(() => (this.#announcer.textContent = message), 50);
  }

  #renderView(kind: string, state: AssistantState, t: Strings): Node[] {
    switch (kind) {
      case 'loading':
        return [
          h('div', { class: 'loading' }, t.loading, h('div', { class: 'loading-bar', 'aria-hidden': 'true' })),
        ];
      case 'error':
        return [
          h(
            'div',
            { class: 'error', role: 'alert' },
            h('p', { class: 'error-title', role: 'heading', 'aria-level': this.#level(1) }, t.errorTitle),
            h('p', {}, t.errorBody),
            state.errorDetail ? h('code', { dir: 'ltr' }, state.errorDetail) : null,
            h('button', { class: 'retry', type: 'button', onclick: () => void this.#store?.init() }, t.retry),
          ),
        ];
      case 'empty':
        return [this.#renderEmpty(state, t)];
      default:
        return state.turns.map((turn) => this.#renderTurn(turn, state, t));
    }
  }

  /** The constellation lit by every question asked so far (kept between visits). */
  #sky(state: AssistantState, t: Strings): HTMLElement {
    const questions = state.footprint.questions;
    return h(
      'figure',
      { class: 'sky' },
      constellation(questions),
      h('figcaption', {}, t.constellation(litStars(questions), STARS.length, questions)),
    );
  }

  /** Wayfinders: example questions first, then the topic list. */
  #renderEmpty(state: AssistantState, t: Strings): HTMLElement {
    return h(
      'section',
      { class: 'empty' },
      this.#sky(state, t),
      h('p', { class: 'empty-title', role: 'heading', 'aria-level': this.#level(1) }, t.emptyTitle),
      h('p', { class: 'empty-body' }, t.emptyBody),
      h('div', { class: 'dock-slot' }),
      state.examples.length ? h('p', { class: 'group-label' }, t.examplesLabel) : null,
      state.examples.length
        ? h(
            'ul',
            { class: 'examples' },
            ...state.examples.map((example) =>
              h(
                'li',
                {},
                h(
                  'button',
                  {
                    class: 'example',
                    type: 'button',
                    lang: example.lang,
                    dir: dirOf(example.lang),
                    onclick: (e: Event) => {
                      void this.#store?.ask(example.question);
                      this.#refocusAfter(e);
                    },
                  },
                  h('span', {}, keepTogether(example.question)),
                  icon('arrow', 'icon-directional'),
                ),
              ),
            ),
          )
        : null,
      state.topics.length ? h('p', { class: 'group-label' }, t.topicsLabel) : null,
      this.#chipList(state.topics),
    );
  }

  #chipList(items: DocLink[]): HTMLElement {
    return h(
      'ul',
      { class: 'chips' },
      ...items.map((item) =>
        h(
          'li',
          {},
          h(
            'button',
            {
              class: 'chip',
              type: 'button',
              lang: item.lang,
              dir: dirOf(item.lang),
              onclick: (e: Event) => {
                this.#store?.openDoc(item.docId);
                this.#refocusAfter(e);
              },
            },
            keepTogether(item.title),
          ),
        ),
      ),
    );
  }

  #renderTurn(turn: Turn, state: AssistantState, t: Strings): HTMLElement {
    const { answer } = turn;
    return h(
      'article',
      { class: 'turn' },
      h(
        'p',
        { class: 'question', dir: 'auto', role: 'heading', 'aria-level': this.#level(1) },
        h('span', { class: 'visually-hidden' }, `${t.youAsked}: `),
        keepTogether(turn.question),
      ),
      h(
        'section',
        { class: 'reply' },
        this.#replyHead(answer.kind, t),
        answer.understood?.length ? understoodNote(answer.understood, t) : null,
        answer.best
          ? this.#renderAnswer(answer.kind, answer.best, answer.more ?? [], t, turn.id, !!answer.otherRoom)
          : this.#renderUnknown(answer.related, state, t),
        turn.footprint
          ? answerReceipt(turn.footprint, state.lang, t, () => void this.#openSavings())
          : null,
        answer.best && answer.related.length
          ? h(
              'div',
              { class: 'related' },
              h('p', { class: 'group-label' }, t.seeAlso),
              this.#chipList(answer.related),
            )
          : null,
      ),
    );
  }

  /** Identifier: who is answering and how strong the match is. */
  #replyHead(kind: AnswerKind, t: Strings): HTMLElement {
    const label = kind === 'answer' ? t.matchStrong : kind === 'partial' ? t.matchPartial : t.badgeUnknown;
    return h(
      'div',
      { class: 'reply-head' },
      logo('avatar'),
      h('span', { class: 'reply-name', lang: 'fr' }, 'Dalil'),
      h('span', { class: 'badge', 'data-kind': kind }, label),
    );
  }

  #renderAnswer(kind: AnswerKind, best: Chunk, more: Chunk[], t: Strings, turnId: number, otherRoom: boolean): HTMLElement {
    const sourceChip = best.url
      ? h(
          'a',
          {
            class: 'cite-chip',
            href: best.url,
            target: '_blank',
            rel: 'noopener noreferrer',
            title: t.openSource,
          },
          icon('doc'),
          h('span', { dir: 'auto' }, best.source),
          icon('external'),
        )
      : h('span', { class: 'cite-chip' }, icon('doc'), h('span', { dir: 'auto' }, best.source));

    return h(
      'div',
      { class: 'card' },
      otherRoom ? h('p', { class: 'note' }, t.otherRoomNote) : null,
      kind === 'partial' ? h('p', { class: 'note' }, t.partialNote) : null,
      h(
        'div',
        { lang: best.lang, dir: dirOf(best.lang) },
        h('p', { class: 'reply-title', role: 'heading', 'aria-level': this.#level(2) }, keepTogether(best.title)),
        // Fiction is never shown as fact: the label sits under the title, in the answer's language.
        best.kind === 'imagined' ? h('p', { class: 'fiction' }, imaginedLabel(best.lang, best.year)) : null,
        best.heading ? h('p', { class: 'reply-heading' }, best.heading) : null,
      ),
      this.#renderPassage(best),
      more.length
        ? h(
            'div',
            { class: 'more' },
            h('p', { class: 'group-label' }, t.alsoInDoc),
            ...more.map((chunk) =>
              h(
                'section',
                { class: 'more-section', lang: chunk.lang, dir: dirOf(chunk.lang) },
                chunk.heading ? h('p', { class: 'reply-heading' }, chunk.heading) : null,
                this.#renderPassage(chunk),
              ),
            ),
          )
        : null,
      h(
        'div',
        { class: 'answer-actions' },
        this.#listenButton(turnId, best),
        h(
          'button',
          {
            class: 'answer-action',
            type: 'button',
            'aria-label': t.shareLabel(best.title),
            'aria-haspopup': 'dialog',
            onclick: () => this.#openShare(turnId),
          },
          icon('share'),
          h('span', {}, t.share),
        ),
      ),
      h(
        'footer',
        { class: 'cite' },
        h('span', { class: 'visually-hidden' }, `${t.sourceLabel}: `),
        sourceChip,
        h('p', { class: 'trust' }, t.trustQuoted),
      ),
    );
  }

  /** Show one panel in the shared native modal (focus trap, Esc and focus return are built in). */
  #showDialog(variant: 'ticket' | 'display' | 'share' | 'measures', titleId: string, content: Node[]): void {
    const state = this.#state;
    if (!state) return;
    const t = STRINGS[state.lang];
    this.#dialog.className = `sheet sheet--${variant}`;
    this.#dialog.setAttribute('aria-labelledby', titleId);
    this.#dialog.lang = state.lang;
    this.#dialog.dir = dirOf(state.lang);
    this.#dialog.replaceChildren(closeButton(t, () => this.#dialog.close()), ...content);
    if (!this.#dialog.open) this.#dialog.showModal();
  }

  /** "What Dalil saved" (a paper ticket) or "Mesures" (live measurements), in one sheet. */
  async #openSavings(view: 'savings' | 'measures' = 'savings'): Promise<void> {
    const state = this.#state;
    if (!state) return;
    const select = (next: 'savings' | 'measures') => void this.#openSavings(next).then(() => this.#focusKey(`tab-${next}`));
    const t = STRINGS[state.lang];
    if (view === 'measures') {
      this.#snapshot = (await this.#store?.runtimeSnapshot()) ?? null;
      this.#sheetView = 'measures';
      this.#showDialog('measures', 'dl-measures-title', [sheetTabs('measures', t, select), this.#measuresContent(state)]);
      return;
    }
    // Real measurement of what this origin stores (app cache + documents).
    const estimate = await navigator.storage?.estimate?.().catch(() => null);
    this.#sheetView = 'savings';
    this.#showDialog('ticket', 'dl-savings-title', [
      sheetTabs('savings', t, select),
      savingsTicket(state.footprint, state.lang, t, estimate?.usage ?? null),
    ]);
  }

  #measuresContent(state: AssistantState): HTMLElement {
    const store = this.#store;
    return measuresPanel(
      state,
      this.#snapshot,
      STRINGS[state.lang],
      {
        runTest: () => void store?.benchmark(),
        copyReport: async () => {
          const report = measurementReport({
            perf: state.perf,
            runtime: this.#snapshot ?? { code: null, storageBytes: null, heapBytes: null, device: { cores: null, memoryGb: null, connection: null, saveData: null } },
            docCount: state.sync.docCount,
            version: __DALIL_VERSION__,
            userAgent: navigator.userAgent,
            measuredAt: new Date(),
          });
          return (await store?.copyText(report)) ?? false;
        },
      },
      { testRuns: BENCHMARK_RUNS },
    );
  }

  /** Redraw the measurements in place, keeping focus and scroll where they were. */
  #renderMeasures(state: AssistantState): void {
    const old = this.#dialog.querySelector('.measures');
    if (!old) return;
    const focusKey = (this.#root.activeElement as HTMLElement | null)?.dataset?.key;
    const scroll = this.#dialog.scrollTop;
    old.replaceWith(this.#measuresContent(state));
    this.#dialog.scrollTop = scroll;
    if (focusKey) this.#focusKey(focusKey);
  }

  #focusKey(key: string): void {
    this.#dialog.querySelector<HTMLElement>(`[data-key="${key}"]`)?.focus();
  }

  /** "Partager": the message as it will be sent, its SMS cost, and the channels. */
  #openShare(turnId: number): void {
    const state = this.#state;
    const store = this.#store;
    const draft = store?.shareDraft(turnId);
    if (!state || !store || !draft) return;
    this.#showDialog('share', 'dl-share-title', [
      sharePanel(draft, state.lang, state.online, STRINGS[state.lang], {
        copy: () => store.share(turnId, 'copy'),
        native: store.canShareNative() ? () => void store.share(turnId, 'native') : undefined,
      }),
    ]);
  }

  /** "Affichage": text size and contrast, applied live. */
  #openDisplay(): void {
    const state = this.#state;
    const store = this.#store;
    if (!state || !store) return;
    this.#showDialog('display', 'dl-display-title', [
      displayPanel(state.prefs, STRINGS[state.lang], {
        setTextSize: (size) => store.setTextSize(size),
        setContrast: (contrast) => store.setContrast(contrast),
        openSavings: (view) => void this.#openSavings(view).then(() => this.#focusKey(`tab-${view}`)),
      }),
    ]);
  }

  /** Weak or no match: say so, then point to the closest documents or all topics. */
  #renderUnknown(closest: Chunk[], state: AssistantState, t: Strings): HTMLElement {
    const suggestions: DocLink[] = closest.length ? closest : state.topics;
    return h(
      'div',
      { class: 'card' },
      h('p', { class: 'unknown-title' }, t.unknownTitle),
      h('p', { class: 'unknown-body' }, suggestions.length ? t.unknownBody : t.unknownNoTopics),
      suggestions.length ? this.#chipList(suggestions) : null,
    );
  }

  /** Paragraphs and "- " lists, rendered as text nodes only. */
  #renderPassage(chunk: Chunk): HTMLElement {
    const blocks = chunk.text.split(/\n\n+/).map((block) => {
      const lines = block.split('\n');
      if (lines.every((line) => line.startsWith('- '))) {
        return h('ul', {}, ...lines.map((line) => h('li', {}, keepTogether(line.slice(2)))));
      }
      return h('p', {}, keepTogether(lines.join(' ')));
    });
    return h('div', { class: 'passage', lang: chunk.lang, dir: dirOf(chunk.lang) }, ...blocks);
  }
}

/** Transparency: which dialect words were read as which standard words, e.g. «شنهو» ≈ «ما هو». */
function understoodNote(matches: { term: string; means: string[] }[], t: Strings): HTMLElement {
  return h(
    'p',
    { class: 'understood' },
    h('span', { class: 'understood-label' }, `${t.understood}: `),
    ...matches.flatMap((m, i) => [
      i ? ', ' : null,
      h('bdi', {}, `«${m.term}»`),
      ' ≈ ',
      h('bdi', {}, `«${m.means.join(' / ')}»`),
    ]),
  );
}
