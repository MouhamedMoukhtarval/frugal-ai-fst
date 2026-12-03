/**
 * Live measurements (pure part): time statistics and the report the
 * "Mesures" panel copies. Every value comes from the running browser;
 * null means the browser does not expose it.
 */

export interface TimeStats {
  count: number;
  median: number;
  /** 95th percentile: 19 answers out of 20 are at least this fast. */
  p95: number;
  max: number;
  total: number;
}

/** Nearest-rank percentile of a list of values (p in 0..100). */
export function percentile(values: readonly number[], p: number): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1];
}

export function timeStats(values: readonly number[]): TimeStats | null {
  if (!values.length) return null;
  return {
    count: values.length,
    median: percentile(values, 50),
    p95: percentile(values, 95),
    max: Math.max(...values),
    total: values.reduce((sum, v) => sum + v, 0),
  };
}

/** Size of the app code as this page load got it. */
export interface CodeSize {
  /** Uncompressed bytes the browser runs. */
  decoded: number;
  /** Bytes as stored or served (compressed when the server compresses). */
  encoded: number;
  /** Bytes that crossed the network for this load; 0 when served from the device. */
  transferred: number;
}

export interface DeviceInfo {
  cores: number | null;
  memoryGb: number | null;
  /** e.g. "4g", "3g" (Network Information API). */
  connection: string | null;
  saveData: boolean | null;
}

/** Everything measured outside the store, read when the panel opens. */
export interface RuntimeSnapshot {
  code: CodeSize | null;
  storageBytes: number | null;
  heapBytes: number | null;
  device: DeviceInfo;
}

/** What the store measures while it runs. */
export interface PerfState {
  /** Milliseconds from page start until the documents were searchable. */
  readyMs: number | null;
  /** Time to build the search index from the stored documents. */
  indexMs: number | null;
  /** Measured time of every searched answer this session. */
  answerMs: number[];
  /** Network requests that started while an answer was being computed. */
  requestsDuringAnswers: number;
  /** Bytes of the searchable documents held in memory (UTF-8). */
  docBytes: number | null;
  /** Bytes downloaded by content updates since the page opened. */
  bytesReceived: number;
  benchmark: TimeStats | null;
  benchmarking: boolean;
}

export const emptyPerf = (): PerfState => ({
  readyMs: null,
  indexMs: null,
  answerMs: [],
  requestsDuringAnswers: 0,
  docBytes: null,
  bytesReceived: 0,
  benchmark: null,
  benchmarking: false,
});

export interface ReportInput {
  perf: PerfState;
  runtime: RuntimeSnapshot;
  docCount: number;
  version: string;
  userAgent: string;
  measuredAt: Date;
}

const round = (ms: number): number => Math.round(ms * 100) / 100;
const roundStats = (s: TimeStats | null) =>
  s && { count: s.count, medianMs: round(s.median), p95Ms: round(s.p95), maxMs: round(s.max), totalMs: round(s.total) };

/** Machine-readable report (JSON), so a measurement can be compared and reproduced. */
export function measurementReport(input: ReportInput): string {
  const { perf, runtime } = input;
  return JSON.stringify(
    {
      app: 'Dalil',
      version: input.version,
      measuredAt: input.measuredAt.toISOString(),
      userAgent: input.userAgent,
      speed: {
        readyMs: perf.readyMs === null ? null : round(perf.readyMs),
        indexBuildMs: perf.indexMs === null ? null : round(perf.indexMs),
        answers: roundStats(timeStats(perf.answerMs)),
        benchmark: roundStats(perf.benchmark),
      },
      weight: {
        code: runtime.code,
        documents: { count: input.docCount, bytes: perf.docBytes },
        storageBytes: runtime.storageBytes,
        jsHeapBytes: runtime.heapBytes,
      },
      network: {
        requestsDuringAnswers: perf.requestsDuringAnswers,
        bytesReceivedThisSession: perf.bytesReceived,
      },
      device: runtime.device,
    },
    null,
    2,
  );
}
