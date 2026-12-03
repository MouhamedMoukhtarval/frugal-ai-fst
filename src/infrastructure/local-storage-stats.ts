import type { FootprintTotals } from '../domain/footprint.ts';
import type { StatsRepository } from '../domain/ports.ts';

const KEY = 'dalil.footprint.v1';

/** Totals are a few numbers: localStorage is enough. Failures never block answering. */
export class LocalStorageStats implements StatsRepository {
  readonly #storage: Storage | null;

  constructor(storage: Storage | null = globalThis.localStorage ?? null) {
    this.#storage = storage;
  }

  load(): FootprintTotals | null {
    try {
      const raw = this.#storage?.getItem(KEY);
      const data = raw ? (JSON.parse(raw) as FootprintTotals) : null;
      return data && typeof data.questions === 'number' ? data : null;
    } catch {
      return null;
    }
  }

  save(totals: FootprintTotals): void {
    try {
      this.#storage?.setItem(KEY, JSON.stringify(totals));
    } catch {
      // Storage full or blocked: totals simply restart next visit.
    }
  }
}
