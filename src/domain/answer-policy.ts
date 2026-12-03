import type { Answer, AnswerKind, Chunk, RetrievalHit } from './types.ts';

/**
 * Confidence thresholds. A retriever reports confidence in [0, 1]; for the
 * keyword retriever it is the share of meaningful query words found in the
 * passage (exact match = 1, prefix/fuzzy match = 0.5).
 */
export const THRESHOLDS = { answer: 0.6, partial: 0.34 } as const;

/** How many other documents to show under an answer or as suggestions. */
export const RELATED_LIMIT = 3;

export function classify(confidence: number): AnswerKind {
  if (confidence >= THRESHOLDS.answer) return 'answer';
  if (confidence >= THRESHOLDS.partial) return 'partial';
  return 'unknown';
}

/** Best passage per document, keeping the retriever's ranking order. */
function bestPerDoc(hits: RetrievalHit[]): RetrievalHit[] {
  const seen = new Set<string>();
  const out: RetrievalHit[] = [];
  for (const hit of hits) {
    if (seen.has(hit.chunk.docId)) continue;
    seen.add(hit.chunk.docId);
    out.push(hit);
  }
  return out;
}

/**
 * Turn ranked hits into what the user sees. Never invents text: an answer is
 * always a stored passage with its source, and a weak match becomes "unknown"
 * with suggestions instead of a guess.
 */
export function composeAnswer(hits: RetrievalHit[], elapsedMs: number): Answer {
  const perDoc = bestPerDoc(hits);
  const top = perDoc[0];
  if (!top) return { kind: 'unknown', best: null, related: [], confidence: 0, elapsedMs };

  const kind = classify(top.confidence);
  const toChunks = (list: RetrievalHit[]): Chunk[] => list.map((h) => h.chunk);

  if (kind === 'unknown') {
    return {
      kind,
      best: null,
      related: toChunks(perDoc.slice(0, RELATED_LIMIT)),
      confidence: top.confidence,
      elapsedMs,
    };
  }
  return {
    kind,
    best: top.chunk,
    related: toChunks(perDoc.slice(1, 1 + RELATED_LIMIT)),
    confidence: top.confidence,
    elapsedMs,
  };
}
