import type { CodeSize, DeviceInfo, RuntimeSnapshot } from '../domain/measures.ts';
import type { RuntimeMetrics } from '../domain/ports.ts';

/** Chrome-only extras, typed locally (not in the standard DOM types). */
interface ChromeExtras {
  deviceMemory?: number;
  connection?: { effectiveType?: string; saveData?: boolean };
}
interface ChromeMemory {
  memory?: { usedJSHeapSize?: number };
}

/**
 * Measurements from standard browser APIs: Resource Timing, Cache Storage,
 * StorageManager and Navigator. Anything a browser does not expose is null.
 */
export class BrowserMetrics implements RuntimeMetrics {
  /** URL of the script that holds the app code (null if unknown, e.g. bundled by a host). */
  readonly #codeUrl: string | null;

  constructor(codeUrl: string | null) {
    this.#codeUrl = codeUrl;
  }

  now(): number {
    return performance.now();
  }

  requestsBetween(start: number, end: number): number {
    return performance
      .getEntriesByType('resource')
      .filter((entry) => entry.startTime >= start && entry.startTime <= end).length;
  }

  async snapshot(): Promise<RuntimeSnapshot> {
    const [code, estimate] = await Promise.all([
      this.#codeSize(),
      navigator.storage?.estimate?.().catch(() => null) ?? Promise.resolve(null),
    ]);
    return {
      code,
      storageBytes: estimate?.usage ?? null,
      heapBytes: (performance as Performance & ChromeMemory).memory?.usedJSHeapSize ?? null,
      device: this.#device(),
    };
  }

  async #codeSize(): Promise<CodeSize | null> {
    if (!this.#codeUrl) return null;
    const entry = performance
      .getEntriesByName(this.#codeUrl, 'resource')
      .at(-1) as PerformanceResourceTiming | undefined;
    if (entry && entry.decodedBodySize > 0) {
      return { decoded: entry.decodedBodySize, encoded: entry.encodedBodySize, transferred: entry.transferSize };
    }
    // Served by the service worker without timing details: read the cached copy.
    const cached = await globalThis.caches?.match(this.#codeUrl).catch(() => undefined);
    if (!cached) return null;
    const bytes = (await cached.blob()).size;
    return { decoded: bytes, encoded: bytes, transferred: 0 };
  }

  #device(): DeviceInfo {
    const nav = navigator as Navigator & ChromeExtras;
    return {
      cores: nav.hardwareConcurrency || null,
      memoryGb: nav.deviceMemory ?? null,
      connection: nav.connection?.effectiveType ?? null,
      saveData: nav.connection?.saveData ?? null,
    };
  }
}
