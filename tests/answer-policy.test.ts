import { describe, expect, it } from 'vitest';
import { composeAnswer } from '../src/domain/answer-policy.ts';
import type { Chunk, RetrievalHit } from '../src/domain/types.ts';

const chunk = (docId: string, index: number, heading = `Section ${index}`): Chunk => ({
  id: `${docId}#${index}`,
  docId,
  title: `Title ${docId}`,
  heading,
  lang: 'fr',
  source: 'src',
  tags: [],
  text: `text ${docId} ${index}`,
});
const hit = (c: Chunk, confidence: number, sectionConfidence?: number, score = 10): RetrievalHit => ({
  chunk: c,
  score,
  confidence,
  sectionConfidence,
});
const sections = (a: ReturnType<typeof composeAnswer>) => [a.best?.id, ...(a.more ?? []).map((c) => c.id)];

describe('composeAnswer: sections of the answering document', () => {
  it('keeps the document of the top hit, then shows the section that matches on its own words', () => {
    const answer = composeAnswer(
      [hit(chunk('a', 1), 1, 0.3), hit(chunk('b', 1), 0.9, 1), hit(chunk('a', 2), 0.9, 0.8)],
      1,
    );
    expect(answer.best?.id).toBe('a#2');
    expect(answer.related.map((c) => c.docId)).toEqual(['b']);
  });

  it('adds strong companion sections in document order, at most two', () => {
    const answer = composeAnswer(
      [hit(chunk('a', 3), 1, 1), hit(chunk('a', 4), 1, 0.9), hit(chunk('a', 1), 1, 0.8), hit(chunk('a', 2), 1, 0.8)],
      1,
    );
    expect(sections(answer)).toEqual(['a#3', 'a#1', 'a#4']);
  });

  it('leaves out sections that only share the title', () => {
    const answer = composeAnswer([hit(chunk('a', 1), 1, 1), hit(chunk('a', 2), 1, 0.4)], 1);
    expect(answer.more).toBeUndefined();
  });

  it('follows an introduction with the best real section', () => {
    const answer = composeAnswer(
      [hit(chunk('a', 0, ''), 1, 1), hit(chunk('a', 2), 1, 0.2), hit(chunk('a', 1), 1, 0.1)],
      1,
    );
    expect(sections(answer)).toEqual(['a#0', 'a#2']);
  });

  it('falls back to confidence when the retriever gives no section confidence', () => {
    const answer = composeAnswer([hit(chunk('a', 1), 0.7), hit(chunk('a', 2), 0.9)], 1);
    expect(answer.best?.id).toBe('a#2');
    expect(answer.kind).toBe('answer');
  });

  it('shows nothing for an unknown answer', () => {
    const answer = composeAnswer([hit(chunk('a', 1), 0.1, 0.1)], 1);
    expect(answer.kind).toBe('unknown');
    expect(answer.best).toBeNull();
    expect(answer.more).toBeUndefined();
  });
});
