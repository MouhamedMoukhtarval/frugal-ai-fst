/**
 * Answer-quality evaluation over content/eval/questions.json.
 *
 * Every question ends in one of five outcomes:
 *   found    in scope, answered (or partial) from an expected document
 *   missed   in scope, Dalil said "I don't know"
 *   wrong    in scope, answered from an unrelated document (the worst case)
 *   refused  out of scope, Dalil said "I don't know" (correct)
 *   overreach out of scope, Dalil showed a document anyway
 */
import type { AnswerKind, Lang } from '../src/domain/types.ts';

export interface EvalQuestion {
  q: string;
  lang: Lang;
  expect: string | string[] | null;
  style: string;
}

export interface EvalSet {
  topics: Record<string, string[]>;
  questions: EvalQuestion[];
}

export type Outcome = 'found' | 'missed' | 'wrong' | 'refused' | 'overreach';

export interface EvalRow {
  q: string;
  lang: Lang;
  style: string;
  expect: string[] | null;
  outcome: Outcome;
  kind: AnswerKind;
  docId: string | null;
  confidence: number;
}

export interface EvalSummary {
  total: number;
  inScope: number;
  outOfScope: number;
  found: number;
  strong: number;
  missed: number;
  wrong: number;
  refused: number;
  overreach: number;
  /** (found + refused) / total */
  score: number;
}

type Ask = (q: string, lang: Lang) => Promise<{ kind: AnswerKind; best: { docId: string } | null; confidence: number }>;

export async function evaluate(set: EvalSet, ask: Ask): Promise<{ rows: EvalRow[]; summary: EvalSummary }> {
  const rows: EvalRow[] = [];
  for (const item of set.questions) {
    const expect = item.expect === null ? null : [item.expect].flat();
    for (const topic of expect ?? []) {
      if (!set.topics[topic]) throw new Error(`unknown topic "${topic}" in "${item.q}"`);
    }
    const answer = await ask(item.q, item.lang);
    const docId = answer.best?.docId ?? null;
    const shown = answer.kind !== 'unknown';
    let outcome: Outcome;
    if (expect === null) outcome = shown ? 'overreach' : 'refused';
    else if (!shown) outcome = 'missed';
    else outcome = expect.some((t) => set.topics[t].includes(docId ?? '')) ? 'found' : 'wrong';
    rows.push({ q: item.q, lang: item.lang, style: item.style, expect, outcome, kind: answer.kind, docId, confidence: answer.confidence });
  }
  const count = (o: Outcome) => rows.filter((r) => r.outcome === o).length;
  const found = count('found');
  const refused = count('refused');
  return {
    rows,
    summary: {
      total: rows.length,
      inScope: rows.filter((r) => r.expect).length,
      outOfScope: rows.filter((r) => !r.expect).length,
      found,
      strong: rows.filter((r) => r.outcome === 'found' && r.kind === 'answer').length,
      missed: count('missed'),
      wrong: count('wrong'),
      refused,
      overreach: count('overreach'),
      score: rows.length ? (found + refused) / rows.length : 0,
    },
  };
}
