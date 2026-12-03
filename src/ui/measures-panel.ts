/**
 * "Mesures": live measurements, read in this browser on this device.
 * Same dotted-leader rows as the savings ticket, grouped by what a jury
 * checks: speed, weight, network, device. Unavailable values say so.
 */
import type { AssistantState } from '../application/assistant-store.ts';
import { timeStats, type RuntimeSnapshot } from '../domain/measures.ts';
import type { Lang } from '../domain/types.ts';
import { h } from './dom.ts';
import { formatBytes, formatCount, formatMs, type Strings } from './i18n.ts';
import { row } from './receipt.ts';

export interface MeasuresActions {
  runTest(): void;
  copyReport(): Promise<boolean>;
}

/** Number of searches the speed test runs (shown on its button). */
export interface MeasuresOptions {
  testRuns: number;
}

function section(title: string, rows: (HTMLElement | null)[], extra: (Node | null)[] = []): HTMLElement {
  return h(
    'section',
    { class: 'measures-group' },
    h('h3', {}, title),
    h('ul', { class: 'ticket-rows' }, ...rows),
    ...extra,
  );
}

export function measuresPanel(
  state: AssistantState,
  snapshot: RuntimeSnapshot | null,
  t: Strings,
  actions: MeasuresActions,
  { testRuns }: MeasuresOptions,
): HTMLElement {
  const m = t.measures;
  const lang: Lang = state.lang;
  const { perf } = state;
  const na = m.unavailable;
  const ms = (value: number | null) => (value === null ? na : formatMs(value, lang));
  const bytes = (value: number | null) => (value === null ? na : formatBytes(value, lang));
  const answers = timeStats(perf.answerMs);
  const code = snapshot?.code ?? null;
  const device = snapshot?.device;

  const status = h('p', { class: 'share-status', role: 'status' });
  const testButton = h(
    'button',
    {
      class: 'share-action measures-test',
      type: 'button',
      'data-key': 'test',
      // aria-disabled, not disabled: the button keeps keyboard focus while the test runs.
      'aria-disabled': String(perf.benchmarking),
      onclick: () => actions.runTest(),
    },
    perf.benchmarking ? m.running : m.runTest(formatCount(testRuns, lang)),
  );

  const connection = !state.online
    ? m.offline
    : device?.connection
      ? `${device.connection.toUpperCase()}${device.saveData ? `, ${m.saveData}` : ''}`
      : na;

  return h(
    'div',
    { class: 'panel measures' },
    h('h2', { id: 'dl-measures-title' }, m.title),
    h('p', { class: 'panel-note' }, m.intro),
    section(
      m.speed,
      [
        row(m.ready, ms(perf.readyMs)),
        row(m.index, ms(perf.indexMs)),
        answers ? row(m.answerMedian(formatCount(answers.count, lang)), ms(answers.median)) : null,
        answers ? row(m.answerP95, ms(answers.p95)) : null,
        perf.benchmark ? row(m.testTotal(formatCount(perf.benchmark.count, lang)), ms(perf.benchmark.total)) : null,
        perf.benchmark ? row(m.testMedian, ms(perf.benchmark.median)) : null,
        perf.benchmark ? row(m.testP95, ms(perf.benchmark.p95)) : null,
      ],
      [answers ? null : h('p', { class: 'panel-note' }, m.noAnswers), testButton],
    ),
    section(m.weight, [
      row(
        m.code,
        code
          ? code.encoded > 0 && code.encoded < code.decoded
            ? `${formatBytes(code.decoded, lang)} (${m.compressed(formatBytes(code.encoded, lang))})`
            : formatBytes(code.decoded, lang)
          : na,
      ),
      row(m.codeNow, code ? (code.transferred === 0 ? m.fromDevice : formatBytes(code.transferred, lang)) : na),
      row(m.docs(formatCount(state.sync.docCount, lang)), bytes(perf.docBytes)),
      row(m.storage, bytes(snapshot?.storageBytes ?? null)),
      row(m.heap, bytes(snapshot?.heapBytes ?? null)),
    ]),
    section(m.network, [
      // The proof that answering never uses the network: counted, not claimed.
      row(m.requests, formatCount(perf.requestsDuringAnswers, lang), perf.requestsDuringAnswers === 0 ? 'ticket-row--good' : ''),
      row(m.received, formatBytes(perf.bytesReceived, lang)),
    ]),
    section(m.device, [
      row(m.cpu, device?.cores ? m.cores(formatCount(device.cores, lang)) : na),
      row(m.ram, device?.memoryGb ? m.ramValue(formatCount(device.memoryGb, lang)) : na),
      row(m.connection, connection),
    ]),
    h(
      'button',
      {
        class: 'share-action measures-copy',
        type: 'button',
        'data-key': 'copy',
        onclick: async () => {
          const ok = await actions.copyReport();
          status.textContent = ok ? m.copied : m.copyFailed;
          status.dataset.ok = String(ok);
        },
      },
      m.copy,
    ),
    status,
  );
}

/** "Économies | Mesures": two views of the same sheet. */
export function sheetTabs(active: 'savings' | 'measures', t: Strings, select: (view: 'savings' | 'measures') => void): HTMLElement {
  const tab = (view: 'savings' | 'measures', label: string) =>
    h(
      'button',
      { class: 'lang', type: 'button', 'data-key': `tab-${view}`, 'aria-pressed': String(view === active), onclick: () => select(view) },
      label,
    );
  return h(
    'div',
    { class: 'langs sheet-tabs', role: 'group', 'aria-label': `${t.measures.savingsTab}, ${t.measures.tab}` },
    tab('savings', t.measures.savingsTab),
    tab('measures', t.measures.tab),
  );
}
