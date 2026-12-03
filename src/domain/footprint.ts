/**
 * Footprint of answering on the device versus asking a cloud AI service.
 * Every constant is either a published figure (with its source) or an
 * explicit assumption, and the UI shows them all in "How it's calculated".
 */

export interface Reference {
  value: number;
  unit: string;
  /** Short citation shown to users. */
  label: string;
  /** Link to the source; null for our own stated assumptions. */
  url: string | null;
}

export const REFERENCES = {
  /** Comprehensive per-prompt figure; Google's narrower method gives 0.10 Wh. */
  cloudPromptWh: {
    value: 0.24,
    unit: 'Wh',
    label: 'Google (2025): median Gemini Apps text prompt',
    url: 'https://cloud.google.com/blog/products/infrastructure/measuring-the-environmental-impact-of-ai-inference',
  },
  /** 0.15 kWh per GB = 0.15 Wh per MB. */
  mobileWhPerMB: {
    value: 0.15,
    unit: 'Wh/MB',
    label: 'GSMA Intelligence (2023 global average): 0.15 kWh/GB of mobile data',
    url: 'https://www.gsma.com/get-involved/gsma-foundry/wp-content/uploads/2024/12/131224-True-North-Green-Network.pdf',
  },
  phoneCpuWatts: {
    value: 2,
    unit: 'W',
    label: 'Assumption: smartphone processor power while busy',
    url: null,
  },
  phoneBatteryWh: {
    value: 15,
    unit: 'Wh',
    label: 'Assumption: typical 4,000 mAh phone battery at 3.85 V',
    url: null,
  },
} as const satisfies Record<string, Reference>;

const MS_PER_HOUR = 3_600_000;
const BYTES_PER_MB = 1_000_000;

/** Energy the phone spends searching for `computeMs` milliseconds. */
export const deviceEnergyWh = (computeMs: number): number =>
  (computeMs / MS_PER_HOUR) * REFERENCES.phoneCpuWatts.value;

/** Energy to move `bytes` over a mobile network. */
export const networkEnergyWh = (bytes: number): number =>
  (bytes / BYTES_PER_MB) * REFERENCES.mobileWhPerMB.value;

/** A cloud AI request: inference plus sending the question and receiving the answer. */
export const cloudEnergyWh = (exchangedBytes: number): number =>
  REFERENCES.cloudPromptWh.value + networkEnergyWh(exchangedBytes);

const utf8Bytes = (text: string): number => new TextEncoder().encode(text).length;

/** One answer's receipt. */
export interface AnswerFootprint {
  /** Bytes sent over the internet to answer: always 0 for Dalil. */
  networkBytes: number;
  computeMs: number;
  deviceWh: number;
  /** What the same question would cost a cloud AI service. */
  cloudWh: number;
  /** cloudWh / deviceWh. */
  ratio: number;
}

export function answerFootprint(question: string, answerText: string, computeMs: number): AnswerFootprint {
  const deviceWh = deviceEnergyWh(computeMs);
  const cloudWh = cloudEnergyWh(utf8Bytes(question) + utf8Bytes(answerText));
  return {
    networkBytes: 0,
    computeMs,
    deviceWh,
    cloudWh,
    ratio: deviceWh > 0 ? cloudWh / deviceWh : 0,
  };
}

/** Running totals kept on the device. */
export interface FootprintTotals {
  since: string;
  questions: number;
  computeMs: number;
  /** Energy a cloud AI service would have used for the same questions. */
  cloudWh: number;
  syncs: number;
  /** Document bytes actually downloaded. */
  bytesDownloaded: number;
  /** Bytes not downloaded because unchanged documents were kept. */
  bytesAvoided: number;
}

export const emptyTotals = (now: Date): FootprintTotals => ({
  since: now.toISOString(),
  questions: 0,
  computeMs: 0,
  cloudWh: 0,
  syncs: 0,
  bytesDownloaded: 0,
  bytesAvoided: 0,
});

export const addAnswer = (t: FootprintTotals, f: AnswerFootprint): FootprintTotals => ({
  ...t,
  questions: t.questions + 1,
  computeMs: t.computeMs + f.computeMs,
  cloudWh: t.cloudWh + f.cloudWh,
});

export const addSync = (t: FootprintTotals, downloaded: number, total: number): FootprintTotals => ({
  ...t,
  syncs: t.syncs + 1,
  bytesDownloaded: t.bytesDownloaded + downloaded,
  bytesAvoided: t.bytesAvoided + Math.max(0, total - downloaded),
});

/** Derived figures for the savings panel. */
export interface SavingsSummary {
  deviceWh: number;
  cloudWh: number;
  savedWh: number;
  /** savedWh as a share of one phone charge (0.016 = 1.6 %). */
  phoneCharges: number;
  networkSavedWh: number;
}

export function summarize(t: FootprintTotals): SavingsSummary {
  const deviceWh = deviceEnergyWh(t.computeMs);
  const networkSavedWh = networkEnergyWh(t.bytesAvoided);
  const savedWh = Math.max(0, t.cloudWh - deviceWh) + networkSavedWh;
  return {
    deviceWh,
    cloudWh: t.cloudWh,
    savedWh,
    phoneCharges: savedWh / REFERENCES.phoneBatteryWh.value,
    networkSavedWh,
  };
}
