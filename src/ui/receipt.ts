/**
 * Eco-receipt: per-answer strip and the "What Dalil saved" ticket.
 * Pure rendering from domain figures; no state of its own.
 */
import { REFERENCES, summarize, type AnswerFootprint, type FootprintTotals } from '../domain/footprint.ts';
import type { Lang } from '../domain/types.ts';
import { h, icon, logo } from './dom.ts';
import {
  formatBytes,
  formatCount,
  formatDate,
  formatEnergy,
  formatMs,
  formatShare,
  formatSize,
  formatTimes,
  type Strings,
} from './i18n.ts';

/** The strip under an answer: network, compute, energy, and the comparison. */
export function answerReceipt(f: AnswerFootprint, lang: Lang, t: Strings, onDetails: () => void): HTMLElement {
  const cell = (label: string, value: string, highlight = false, ltr = false) =>
    h(
      'div',
      { class: highlight ? 'receipt-cell receipt-cell--zero' : 'receipt-cell' },
      h('dt', {}, label),
      h('dd', ltr ? { dir: 'ltr' } : {}, value),
    );
  return h(
    'div',
    { class: 'receipt' },
    h(
      'dl',
      { class: 'receipt-cells' },
      cell(t.receiptNetwork, formatBytes(f.networkBytes, lang), true),
      cell(t.receiptCompute, formatMs(f.computeMs, lang)),
      cell(t.receiptEnergy, `≈\u00A0${formatEnergy(f.deviceWh, lang)}`, false, true),
    ),
    h(
      'p',
      { class: 'receipt-ratio' },
      f.ratio > 0 ? t.receiptRatio(formatTimes(f.ratio, lang)) : null,
      ' ',
      h('button', { class: 'link', type: 'button', onclick: onDetails }, t.receiptDetails),
    ),
  );
}

/** One dotted-leader line. Energy values (Latin units) are isolated as LTR so Arabic keeps "≈ 2 µWh". */
export function row(label: string, value: string, extra = '', ltr = false): HTMLElement {
  return h(
    'li',
    { class: `ticket-row ${extra}`.trim() },
    h('span', { class: 'ticket-label' }, label),
    h('span', { class: 'ticket-leader', 'aria-hidden': 'true' }),
    h('span', ltr ? { class: 'ticket-value', dir: 'ltr' } : { class: 'ticket-value' }, value),
  );
}

/** The full ticket shown in the savings dialog. */
export function savingsTicket(
  totals: FootprintTotals,
  lang: Lang,
  t: Strings,
  storedBytes: number | null,
): HTMLElement {
  const s = summarize(totals);
  const refs = Object.entries(REFERENCES) as [keyof typeof REFERENCES, (typeof REFERENCES)[keyof typeof REFERENCES]][];

  return h(
    'div',
    { class: 'ticket' },
    h(
      'div',
      { class: 'ticket-head' },
      logo('ticket-logo'),
      h('h2', { id: 'dl-savings-title' }, t.savingsTitle),
      h('p', {}, t.savingsSince(formatDate(totals.since, lang))),
    ),
    totals.questions === 0 ? h('p', { class: 'ticket-empty' }, t.savingsEmpty) : null,
    h(
      'ul',
      { class: 'ticket-rows' },
      row(t.rowQuestions, formatCount(totals.questions, lang)),
      row(t.rowSentForAnswers, formatBytes(0, lang)),
      row(t.rowDeviceEnergy, `≈\u00A0${formatEnergy(s.deviceWh, lang)}`, '', true),
      row(t.rowCloudEnergy, `≈\u00A0${formatEnergy(s.cloudWh, lang)}`, '', true),
    ),
    h(
      'ul',
      { class: 'ticket-rows' },
      row(t.rowSyncs, formatCount(totals.syncs, lang)),
      row(t.rowDownloaded, formatSize(totals.bytesDownloaded, lang)),
      row(t.rowAvoided, formatSize(totals.bytesAvoided, lang)),
      storedBytes !== null ? row(t.rowStored, formatSize(storedBytes, lang)) : null,
    ),
    h(
      'div',
      { class: 'ticket-total' },
      h('ul', { class: 'ticket-rows' }, row(t.totalSaved, `≈\u00A0${formatEnergy(s.savedWh, lang)}`, 'ticket-row--total', true)),
      h('p', { class: 'ticket-equivalent' }, t.phoneEquivalent(formatShare(s.phoneCharges, lang))),
    ),
    h('p', { class: 'ticket-motto' }, t.motto),
    h(
      'details',
      { class: 'ticket-how' },
      h('summary', {}, t.howTitle),
      h('p', {}, t.howBody),
      h(
        'ul',
        {},
        ...refs.map(([key, ref]) =>
          h(
            'li',
            {},
            ref.url
              ? h('a', { href: ref.url, target: '_blank', rel: 'noopener noreferrer' }, t.refs[key])
              : h('span', {}, t.refs[key]),
            h('span', { class: 'ticket-ref-value', dir: 'ltr' }, `${ref.value} ${ref.unit}`),
          ),
        ),
      ),
    ),
  );
}

/** Close button used at the top of the dialog. */
export const closeButton = (t: Strings, onClose: () => void): HTMLElement =>
  h('button', { class: 'ticket-close', type: 'button', 'aria-label': t.close, title: t.close, onclick: onClose }, icon('close'));
