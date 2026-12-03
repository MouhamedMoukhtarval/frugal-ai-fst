import type { AssistantState, AssistantStore, Turn } from '../application/assistant-store.ts';
import { LANGS, type Chunk, type Lang } from '../domain/types.ts';
import styles from './assistant.css?inline';
import { h } from './dom.ts';
import { dirOf, STRINGS, type Strings } from './i18n.ts';
import tokens from './tokens.css?inline';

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

/**
 * <dalil-assistant>: presentation only. It renders the store's state and
 * forwards user actions to the store; it holds no business logic.
 */
export class DalilAssistant extends HTMLElement {
  #store: AssistantStore | null = null;
  #unsubscribe: (() => void) | null = null;
  readonly #root: ShadowRoot;

  // Persistent parts of the shell.
  readonly #tagline = h('p', { class: 'tagline' });
  readonly #status = h('p', { class: 'status', role: 'status' });
  readonly #langs = h('div', { class: 'langs', role: 'group' });
  readonly #log = h('main', { class: 'log' });
  readonly #column = h('div', { class: 'column', 'aria-live': 'polite' });
  readonly #label = h('label', { class: 'visually-hidden', for: 'dl-question' });
  readonly #input = h('input', {
    id: 'dl-question',
    type: 'text',
    autocomplete: 'off',
    enterkeyhint: 'send',
    maxlength: '300',
  });
  readonly #submit = h('button', { class: 'primary', type: 'submit' });

  // What the log currently shows, to append turns instead of redrawing.
  #view: { kind: string; lang: Lang | null; turns: number } = { kind: '', lang: null, turns: 0 };

  constructor() {
    super();
    this.#root = this.attachShadow({ mode: 'open' });
    const sheet = h('style', {}, `${tokens}\n${styles}`);
    const form = h(
      'form',
      { class: 'column', onsubmit: (e: Event) => this.#onSubmit(e) },
      this.#label,
      this.#input,
      this.#submit,
    );
    this.#log.append(this.#column);
    this.#root.append(
      sheet,
      h(
        'div',
        { class: 'shell' },
        h(
          'header',
          { class: 'bar' },
          h(
            'div',
            {},
            h(
              'p',
              { class: 'brand' },
              h('span', { class: 'brand-latin', lang: 'fr' }, 'Dalil'),
              h('span', { class: 'brand-ar', lang: 'ar', dir: 'rtl' }, 'دليل'),
            ),
            this.#tagline,
          ),
          this.#status,
          this.#langs,
        ),
        this.#log,
        h('div', { class: 'composer' }, form),
      ),
    );
  }

  set store(store: AssistantStore) {
    this.#unsubscribe?.();
    this.#store = store;
    if (this.isConnected) this.#unsubscribe = store.subscribe((s) => this.#render(s));
  }

  connectedCallback(): void {
    if (this.#store && !this.#unsubscribe) {
      this.#unsubscribe = this.#store.subscribe((s) => this.#render(s));
    }
  }

  disconnectedCallback(): void {
    this.#unsubscribe?.();
    this.#unsubscribe = null;
  }

  #onSubmit(event: Event): void {
    event.preventDefault();
    const question = this.#input.value;
    if (!question.trim()) return;
    this.#input.value = '';
    void this.#store?.ask(question);
  }

  #render(state: AssistantState): void {
    const t = STRINGS[state.lang];
    this.lang = state.lang;
    this.dir = dirOf(state.lang);

    this.#tagline.textContent = t.tagline;
    const key = statusKey(state);
    this.#status.dataset.state = key;
    this.#status.replaceChildren(
      h('span', { class: 'dot', 'aria-hidden': 'true' }),
      h('span', {}, t[STATUS_TEXT[key]] as string),
    );
    this.#renderLangs(state.lang, t);

    this.#label.textContent = t.askLabel;
    this.#input.placeholder = t.askPlaceholder;
    this.#input.disabled = state.status !== 'ready';
    this.#submit.textContent = state.busy ? t.searching : t.askButton;
    this.#submit.disabled = state.status !== 'ready' || state.busy;

    this.#renderLog(state, t);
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
          STRINGS[lang].langName,
        ),
      ),
    );
  }

  #renderLog(state: AssistantState, t: Strings): void {
    const kind = state.status !== 'ready' ? state.status : state.turns.length ? 'turns' : 'empty';
    const sameView = this.#view.kind === kind && this.#view.lang === state.lang;

    if (kind === 'turns' && sameView) {
      // Append only new turns so earlier answers are not re-animated.
      const fresh = state.turns.slice(this.#view.turns);
      for (const turn of fresh) this.#column.append(this.#renderTurn(turn, state, t));
      const last = this.#column.lastElementChild as HTMLElement | null;
      // Scroll the log only (scrollIntoView would also scroll the host page).
      if (fresh.length && last) this.#log.scrollTop = last.offsetTop;
    } else if (!sameView || kind === 'empty') {
      this.#column.replaceChildren(...this.#renderView(kind, state, t));
    }
    this.#view = { kind, lang: state.lang, turns: state.turns.length };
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
            h('h2', {}, t.errorTitle),
            h('p', {}, t.errorBody),
            state.errorDetail ? h('code', { dir: 'ltr' }, state.errorDetail) : null,
            h('button', { class: 'primary', type: 'button', onclick: () => void this.#store?.init() }, t.retry),
          ),
        ];
      case 'empty':
        return [
          h(
            'section',
            { class: 'empty' },
            h('h2', {}, t.emptyTitle),
            h('p', {}, t.emptyBody),
            state.topics.length ? h('p', { class: 'chips-label' }, t.topicsLabel) : null,
            this.#chipList(state.topics.map((topic) => ({ docId: topic.docId, title: topic.title, lang: topic.lang }))),
          ),
        ];
      default:
        return state.turns.map((turn) => this.#renderTurn(turn, state, t));
    }
  }

  #chipList(items: { docId: string; title: string; lang: Lang }[]): HTMLElement {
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
              onclick: () => this.#store?.openDoc(item.docId),
            },
            item.title,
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
      h('p', { class: 'question', dir: 'auto' }, h('span', { class: 'visually-hidden' }, `${t.youAsked}: `), turn.question),
      answer.best
        ? this.#renderAnswer(answer.kind, answer.best, answer.related, answer.elapsedMs, t)
        : this.#renderUnknown(answer.related, state, t),
    );
  }

  #renderAnswer(kind: string, best: Chunk, related: Chunk[], elapsedMs: number, t: Strings): HTMLElement {
    const partial = kind === 'partial';
    return h(
      'section',
      { class: 'reply', 'data-kind': kind },
      h(
        'p',
        { class: 'match' },
        h('span', { class: 'bars', 'aria-hidden': 'true' }, h('span'), h('span'), h('span')),
        partial ? t.matchPartial : t.matchStrong,
      ),
      partial ? h('p', { class: 'note' }, t.partialNote) : null,
      h(
        'div',
        { lang: best.lang, dir: dirOf(best.lang) },
        h('h3', { class: 'reply-title' }, best.title),
        best.heading ? h('p', { class: 'reply-heading' }, best.heading) : null,
      ),
      this.#renderPassage(best),
      h(
        'footer',
        { class: 'source' },
        h('strong', {}, t.sourceLabel),
        best.url
          ? h('a', { href: best.url, target: '_blank', rel: 'noopener noreferrer', dir: 'auto' }, best.source)
          : h('span', { dir: 'auto' }, best.source),
        elapsedMs > 0 ? h('span', { class: 'elapsed' }, t.foundIn(elapsedMs.toFixed(1))) : null,
      ),
      related.length
        ? h('div', { class: 'related' }, h('p', { class: 'chips-label' }, t.seeAlso), this.#chipList(related))
        : null,
    );
  }

  /** Weak or no match: say so, then point to the closest documents or all topics. */
  #renderUnknown(closest: Chunk[], state: AssistantState, t: Strings): HTMLElement {
    const suggestions: { docId: string; title: string; lang: Lang }[] = closest.length ? closest : state.topics;
    return h(
      'section',
      { class: 'reply', 'data-kind': 'unknown' },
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
        return h('ul', {}, ...lines.map((line) => h('li', {}, line.slice(2))));
      }
      return h('p', {}, lines.join(' '));
    });
    return h('div', { class: 'passage', lang: chunk.lang, dir: dirOf(chunk.lang) }, ...blocks);
  }
}
