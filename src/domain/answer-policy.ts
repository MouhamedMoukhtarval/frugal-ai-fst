import type { Answer, AnswerKind, Chunk, RetrievalHit } from './types.ts';

/**
 * Confidence thresholds. A retriever reports confidence in [0, 1]; for the
 * keyword retriever it is the share of meaningful query words found in the
 * passage (exact match = 1, prefix/fuzzy match = 0.5).
 */
export const THRESHOLDS = { answer: 0.6, partial: 0.34 } as const;

/** How many other documents to show under an answer or as suggestions. */
export const RELATED_LIMIT = 3;

/**
 * Inside the answering document, sections are ranked by their own words
 * (sectionConfidence), so the passage shown is the one that answers, not the
 * one the shared title favoured. Other sections join it when they match the
 * question on their own nearly as well: at most MORE_LIMIT, each with at least
 * MORE_MIN of the question's words and MORE_RATIO of the best section's.
 * An introduction alone gives context, not the steps: when it leads, the best
 * real section always follows it.
 */
export const MORE_LIMIT = 2;
export const MORE_MIN = 0.5;
export const MORE_RATIO = 0.75;

const own = (hit: RetrievalHit): number => hit.sectionConfidence ?? hit.confidence;
const sectionIndex = (chunk: Chunk): number => Number(chunk.id.slice(chunk.id.lastIndexOf('#') + 1)) || 0;

/** The section that answers, and its strong companions in document order. */
function sections(hits: RetrievalHit[], top: RetrievalHit): { best: Chunk; more: Chunk[] } {
  const sameDoc = hits
    .filter((h) => h.chunk.docId === top.chunk.docId)
    // Stable: equal section matches keep the retriever's order.
    .sort((a, b) => own(b) - own(a));
  const [lead, ...rest] = sameDoc;
  const floor = Math.max(MORE_MIN, MORE_RATIO * own(lead));
  const isIntro = (h: RetrievalHit) => h.chunk.heading === '';
  const more = rest
    .filter((h, i) => own(h) >= floor || (isIntro(lead) && i === rest.findIndex((r) => !isIntro(r))))
    .slice(0, MORE_LIMIT)
    .map((h) => h.chunk)
    .sort((a, b) => sectionIndex(a) - sectionIndex(b));
  return { best: lead.chunk, more };
}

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
  const { best, more } = sections(hits, top);
  return {
    kind,
    best,
    ...(more.length ? { more } : {}),
    related: toChunks(perDoc.slice(1, 1 + RELATED_LIMIT)),
    confidence: top.confidence,
    elapsedMs,
  };
}
