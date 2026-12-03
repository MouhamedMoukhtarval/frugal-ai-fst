/**
 * "Partager": the message exactly as it will be sent, what it costs in SMS,
 * and one button per channel. SMS first: it works without mobile data.
 */
import { MAX_SMS, smsHref, whatsappHref, type ShareDraft } from '../domain/share.ts';
import type { Lang } from '../domain/types.ts';
import { h, icon } from './dom.ts';
import { dirOf, formatCount, type Strings } from './i18n.ts';

export interface ShareActions {
  copy(): Promise<boolean>;
  /** Present only when the device has its own share sheet. */
  native?: () => void;
}

/** Three small bubbles: how many of the (at most) 3 SMS this message uses. */
function meter(used: number): HTMLElement {
  return h(
    'span',
    { class: 'sms-meter', 'aria-hidden': 'true' },
    ...Array.from({ length: MAX_SMS }, (_, i) => h('span', { 'data-used': String(i < used) })),
  );
}

export function sharePanel(
  draft: ShareDraft,
  uiLang: Lang,
  online: boolean,
  t: Strings,
  actions: ShareActions,
): HTMLElement {
  const status = h('p', { class: 'share-status', role: 'status' });
  const copyButton = h(
    'button',
    {
      class: 'share-action',
      type: 'button',
      onclick: async () => {
        const ok = await actions.copy();
        status.textContent = ok ? t.shareCopied : t.shareCopyFailed;
        status.dataset.ok = String(ok);
      },
    },
    icon('copy'),
    h('span', {}, t.shareCopy),
  );

  return h(
    'div',
    { class: 'panel share' },
    h('h2', { id: 'dl-share-title' }, t.shareTitle),
    h('p', { class: 'panel-note' }, t.shareIntro),
    h(
      'figure',
      { class: 'sms' },
      h('figcaption', { class: 'visually-hidden' }, t.sharePreview),
      // Exactly the text that will be sent, in the answer's language.
      h('p', { class: 'sms-bubble', lang: draft.lang, dir: dirOf(draft.lang) }, draft.text),
    ),
    h(
      'p',
      { class: 'sms-cost' },
      meter(draft.sms.segments),
      h('span', {}, t.shareCost(formatCount(draft.sms.segments, uiLang), formatCount(draft.sms.units, uiLang))),
    ),
    draft.simplifiedFrom !== null
      ? h(
          'p',
          { class: 'sms-note' },
          t.shareSimplified(formatCount(draft.sms.segments, uiLang), formatCount(draft.simplifiedFrom, uiLang)),
        )
      : null,
    draft.complete ? null : h('p', { class: 'sms-note' }, t.shareShortened(formatCount(MAX_SMS, uiLang))),
    h(
      'div',
      { class: 'share-actions' },
      h('a', { class: 'share-action share-action--primary', href: smsHref(draft.text) }, icon('sms'), h('span', {}, t.shareSms)),
      // WhatsApp needs a connection: offered only online.
      online
        ? h(
            'a',
            { class: 'share-action', href: whatsappHref(draft.text), target: '_blank', rel: 'noopener noreferrer' },
            icon('chat'),
            h('span', {}, t.shareWhatsapp),
          )
        : null,
      copyButton,
      actions.native
        ? h('button', { class: 'share-action', type: 'button', onclick: actions.native }, icon('apps'), h('span', {}, t.shareMore))
        : null,
    ),
    status,
  );
}
