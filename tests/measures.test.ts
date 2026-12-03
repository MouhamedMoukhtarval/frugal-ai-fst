import { describe, expect, it } from 'vitest';
import { AssistantStore } from '../src/application/assistant-store.ts';
import { LocalStoragePreferences } from '../src/infrastructure/local-storage-preferences.ts';
import { LocalStorageStats } from '../src/infrastructure/local-storage-stats.ts';
import { createMiniSearchRetriever } from '../src/infrastructure/minisearch-retriever.ts';
import { FakeConnectivity, FakeMetrics, FakeRemote, MemoryCache, release } from './fakes.ts';
import { emptyPerf, measurementReport, percentile, timeStats } from '../src/domain/measures.ts';

describe('percentile (nearest rank)', () => {
  it('gives the median and the 95th percentile', () => {
    const values = Array.from({ length: 20 }, (_, i) => i + 1); // 1..20
    expect(percentile(values, 50)).toBe(10);
    expect(percentile(values, 95)).toBe(19);
    expect(percentile(values, 100)).toBe(20);
  });

  it('does not depend on the input order and handles one value', () => {
    expect(percentile([5, 1, 3], 50)).toBe(3);
    expect(percentile([7], 95)).toBe(7);
    expect(percentile([], 50)).toBe(0);
  });
});

describe('timeStats', () => {
  it('summarizes timings', () => {
    expect(timeStats([2, 1, 4, 3])).toEqual({ count: 4, median: 2, p95: 4, max: 4, total: 10 });
  });

  it('is null without measurements', () => {
    expect(timeStats([])).toBeNull();
  });
});

describe('measurementReport', () => {
  it('produces stable JSON with rounded times and explicit nulls', () => {
    const perf = { ...emptyPerf(), readyMs: 123.4567, indexMs: 4.321, answerMs: [1.111, 2.222], requestsDuringAnswers: 0 };
    const json = JSON.parse(
      measurementReport({
        perf,
        runtime: {
          code: { decoded: 105000, encoded: 33600, transferred: 0 },
          storageBytes: null,
          heapBytes: null,
          device: { cores: 8, memoryGb: null, connection: '4g', saveData: false },
        },
        docCount: 11,
        version: '0.1.0',
        userAgent: 'test',
        measuredAt: new Date('2026-12-04T00:00:00Z'),
      }),
    );
    expect(json.speed).toEqual({
      readyMs: 123.46,
      indexBuildMs: 4.32,
      answers: { count: 2, medianMs: 1.11, p95Ms: 2.22, maxMs: 2.22, totalMs: 3.33 },
      benchmark: null,
    });
    expect(json.network).toEqual({ requestsDuringAnswers: 0, bytesReceivedThisSession: 0 });
    expect(json.weight.storageBytes).toBeNull();
    expect(json.measuredAt).toBe('2026-12-04T00:00:00.000Z');
  });
});

describe('AssistantStore measurements', () => {
  const makeStore = async () => {
    const metrics = new FakeMetrics();
    const store = new AssistantStore(
      {
        remote: new FakeRemote(
          release([
            { id: 'a', body: 'Mot de passe solide et long.', question: 'Comment créer un mot de passe ?' },
            { id: 'b', body: 'Arnaque par SMS.' },
          ]),
        ),
        cache: new MemoryCache(),
        connectivity: new FakeConnectivity(true),
        createRetriever: createMiniSearchRetriever,
        stats: new LocalStorageStats(null),
        preferences: new LocalStoragePreferences(null),
        metrics,
      },
      'fr',
    );
    await store.init();
    return { store, metrics };
  };

  it('records when the documents became searchable and how long the index took', async () => {
    const { store } = await makeStore();
    expect(store.state.perf.readyMs).toBeGreaterThan(0);
    expect(store.state.perf.indexMs).toBe(1);
  });

  it('times every answer and counts requests made while answering', async () => {
    const { store, metrics } = await makeStore();
    await store.ask('mot de passe');
    expect(store.state.perf.answerMs).toHaveLength(1);
    expect(store.state.perf.requestsDuringAnswers).toBe(0);
    metrics.requestsPerAnswer = 2;
    await store.ask('arnaque');
    expect(store.state.perf.requestsDuringAnswers).toBe(2);
  });

  it('runs the speed test without touching the conversation', async () => {
    const { store } = await makeStore();
    await store.benchmark(30);
    expect(store.state.perf.benchmark?.count).toBe(30);
    expect(store.state.perf.benchmarking).toBe(false);
    expect(store.state.turns).toEqual([]);
  });

  it('passes the runtime snapshot through', async () => {
    const { store } = await makeStore();
    expect((await store.runtimeSnapshot())?.device.connection).toBe('3g');
  });
});
