import { describe, expect, it } from 'vitest';
import { loadEngine, loadEvalSet } from '../scripts/eval.ts';
import { evaluate } from '../scripts/evaluate.ts';

// Quality floor over content/eval/questions.json (`npm run eval` prints the details).
// Raise the floor when the engine improves; never lower it to make a change pass.
describe('answer quality (content/eval)', () => {
  it('finds, refuses and never gets worse than the recorded floor', async () => {
    const engine = await loadEngine();
    const { summary } = await evaluate(await loadEvalSet(), (q, lang) => engine.execute(q, lang), engine.docs);
    expect(summary.found).toBeGreaterThanOrEqual(231);
    expect(summary.wrong).toBe(0);
    // Out-of-scope traps that share real words with the documents ("écran",
    // "prix", "service client", "Japon" vs the plastic-eating bacterium found in
    // Japan, "réparer" vs the repair commons) get a document: a word-based
    // engine cannot tell them apart. The counts moved with each content phase
    // (guides, my 68 cards, then Mémoire 2046's 48 exhibits in 3 languages),
    // never with an engine change; measured 16 / 17.
    expect(summary.refused).toBeGreaterThanOrEqual(16);
    expect(summary.overreach).toBeLessThanOrEqual(17);
  });
});

describe('evaluate', () => {
  const set = { topics: { a: ['doc-a'] }, questions: [
    { q: 'found', lang: 'fr' as const, expect: 'a', style: 's' },
    { q: 'missed', lang: 'fr' as const, expect: 'a', style: 's' },
    { q: 'wrong', lang: 'fr' as const, expect: ['a'], style: 's' },
    { q: 'refused', lang: 'fr' as const, expect: null, style: 's' },
    { q: 'overreach', lang: 'fr' as const, expect: null, style: 's' },
  ] };
  const replies = {
    found: { kind: 'answer', best: { docId: 'doc-a' } },
    missed: { kind: 'unknown', best: null },
    wrong: { kind: 'partial', best: { docId: 'doc-b' } },
    refused: { kind: 'unknown', best: null },
    overreach: { kind: 'partial', best: { docId: 'doc-a' } },
  } as const;

  it('classifies every outcome', async () => {
    const { rows, summary } = await evaluate(set, async (q) => ({ ...replies[q as keyof typeof replies], confidence: 0 }));
    expect(rows.map((r) => r.outcome)).toEqual(['found', 'missed', 'wrong', 'refused', 'overreach']);
    expect(summary).toMatchObject({ total: 5, found: 1, strong: 1, missed: 1, wrong: 1, refused: 1, overreach: 1, score: 0.4 });
  });

  it('does not score a question whose topic has no document yet', async () => {
    const { rows, summary } = await evaluate(
      set,
      async (q) => ({ ...replies[q as keyof typeof replies], confidence: 0 }),
      new Set(['doc-b']),
    );
    expect(rows.slice(0, 3).map((r) => r.outcome)).toEqual(['pending', 'pending', 'pending']);
    expect(summary).toMatchObject({ total: 2, pending: 3, refused: 1, overreach: 1, score: 0.5 });
  });

  it('rejects an unknown topic', async () => {
    const bad = { topics: {}, questions: [{ q: 'x', lang: 'fr' as const, expect: 'nope', style: 's' }] };
    await expect(evaluate(bad, async () => ({ kind: 'unknown', best: null, confidence: 0 }))).rejects.toThrow(/unknown topic/);
  });
});
