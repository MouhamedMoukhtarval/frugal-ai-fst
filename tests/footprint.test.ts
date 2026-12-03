import { describe, expect, it } from 'vitest';
import {
  addAnswer,
  addSync,
  answerFootprint,
  cloudEnergyWh,
  deviceEnergyWh,
  emptyTotals,
  networkEnergyWh,
  REFERENCES,
  summarize,
} from '../src/domain/footprint.ts';
import { LocalStorageStats } from '../src/infrastructure/local-storage-stats.ts';

const NOW = new Date('2026-12-03T10:00:00Z');

describe('footprint formulas', () => {
  it('device energy = compute time × assumed processor power', () => {
    // 3.6 s at 2 W = 2 Wh / 1000 = 0.002 Wh
    expect(deviceEnergyWh(3600)).toBeCloseTo(0.002, 9);
    expect(deviceEnergyWh(0)).toBe(0);
  });

  it('network energy uses 0.15 Wh per MB (0.15 kWh/GB)', () => {
    expect(networkEnergyWh(1_000_000)).toBeCloseTo(0.15, 9);
  });

  it('a cloud request costs the published per-prompt energy plus transfer', () => {
    expect(cloudEnergyWh(0)).toBe(REFERENCES.cloudPromptWh.value);
    expect(cloudEnergyWh(2000)).toBeCloseTo(0.24 + 0.0003, 9);
  });

  it('an answer sends nothing over the network and reports the ratio', () => {
    const f = answerFootprint('Comment créer un mot de passe ?', 'Utilisez au moins 12 caractères.', 4);
    expect(f.networkBytes).toBe(0);
    expect(f.deviceWh).toBeCloseTo((4 / 3_600_000) * 2, 12);
    expect(f.ratio).toBeCloseTo(f.cloudWh / f.deviceWh, 6);
    expect(f.ratio).toBeGreaterThan(10_000); // orders of magnitude, not a rounding effect
  });

  it('ratio is 0 (not infinity) when no compute time was measured', () => {
    expect(answerFootprint('q', 'a', 0).ratio).toBe(0);
  });
});

describe('totals', () => {
  it('accumulates answers and syncs, counting avoided downloads', () => {
    let t = emptyTotals(NOW);
    t = addAnswer(t, answerFootprint('q1', 'a1', 3));
    t = addAnswer(t, answerFootprint('q2', 'a2', 5));
    t = addSync(t, 19_000, 19_000); // first visit: everything downloaded
    t = addSync(t, 0, 19_000); // nothing changed
    t = addSync(t, 1_900, 19_000); // one document edited

    expect(t).toMatchObject({ questions: 2, computeMs: 8, syncs: 3, bytesDownloaded: 20_900, bytesAvoided: 36_100 });
    const s = summarize(t);
    expect(s.cloudWh).toBeCloseTo(2 * 0.24, 3);
    expect(s.savedWh).toBeCloseTo(s.cloudWh - s.deviceWh + networkEnergyWh(36_100), 9);
    expect(s.phoneCharges).toBeCloseTo(s.savedWh / 15, 9);
  });
});

describe('LocalStorageStats', () => {
  it('round-trips totals and survives missing or broken storage', () => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    } as Storage;
    const repo = new LocalStorageStats(storage);
    const totals = addAnswer(emptyTotals(NOW), answerFootprint('q', 'a', 2));
    repo.save(totals);
    expect(new LocalStorageStats(storage).load()).toEqual(totals);

    data.set('dalil.footprint.v1', '{not json');
    expect(repo.load()).toBeNull();
    expect(new LocalStorageStats(null).load()).toBeNull();
  });
});
