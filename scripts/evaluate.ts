/**
 * Answer-quality evaluation over content/eval/questions.json.
 *
 * Every question ends in one of five outcomes:
 *   found    in scope, answered (or partial) from an expected document
 *   missed   in scope, Dalil said "I don't know"
 *   wrong    in scope, answered from an unrelated document (the worst case)
 *   refused  out of scope, Dalil said "I don't know" (correct)
 *   overreach out of scope, Dalil showed a document anyway
 *   pending  its topic has no document yet (questions are written before the
 *            documents); not scored until the documents exist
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

export type Outcome = 'found' | 'missed' | 'wrong' | 'refused' | 'overreach' | 'pending';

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
  /** Not scored yet: no document for the expected topic. */
  pending: number;
  /** (found + refused) / total, pending questions excluded */
  score: number;
}

type Ask = (q: string, lang: Lang) => Promise<{ kind: AnswerKind; best: { docId: string } | null; confidence: number }>;

/** `docs`: the documents that exist; a topic none of whose documents exist is pending. */
export async function evaluate(
  set: EvalSet,
  ask: Ask,
  docs?: ReadonlySet<string>,
): Promise<{ rows: EvalRow[]; summary: EvalSummary }> {
  const rows: EvalRow[] = [];
  const written = (topic: string) => !docs || set.topics[topic].some((id) => docs.has(id));
  for (const item of set.questions) {
    const expect = item.expect === null ? null : [item.expect].flat();
    for (const topic of expect ?? []) {
      if (!set.topics[topic]) throw new Error(`unknown topic "${topic}" in "${item.q}"`);
    }
    const answer = await ask(item.q, item.lang);
    const docId = answer.best?.docId ?? null;
    const shown = answer.kind !== 'unknown';
    let outcome: Outcome;
    if (expect !== null && !expect.some(written)) outcome = 'pending';
    else if (expect === null) outcome = shown ? 'overreach' : 'refused';
    else if (!shown) outcome = 'missed';
    else outcome = expect.some((t) => set.topics[t].includes(docId ?? '')) ? 'found' : 'wrong';
    rows.push({ q: item.q, lang: item.lang, style: item.style, expect, outcome, kind: answer.kind, docId, confidence: answer.confidence });
  }
  const count = (o: Outcome) => rows.filter((r) => r.outcome === o).length;
  const found = count('found');
  const refused = count('refused');
  const pending = count('pending');
  const scored = rows.length - pending;
  return {
    rows,
    summary: {
      total: scored,
      inScope: rows.filter((r) => r.expect && r.outcome !== 'pending').length,
      outOfScope: rows.filter((r) => !r.expect).length,
      found,
      strong: rows.filter((r) => r.outcome === 'found' && r.kind === 'answer').length,
      missed: count('missed'),
      wrong: count('wrong'),
      refused,
      overreach: count('overreach'),
      pending,
      score: scored ? (found + refused) / scored : 0,
    },
  };
}
