import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AskQuestion } from '../src/application/ask-question.ts';
import { DialectFormatError, parseDialect, understand } from '../src/domain/dialect.ts';
import { buildPack, parseDoc } from '../src/domain/markdown-doc.ts';
import { MiniSearchRetriever } from '../src/infrastructure/minisearch-retriever.ts';

// Fictional vocabulary: the real Hassaniya list is written by native speakers,
// never invented here. These made-up words only exercise the mechanism.
const VOCAB = [
  { term: 'zorblak', means: ['mot de passe'] },
  { term: 'kifa tuk', means: ['arnaque'] },
  { term: 'تيكاو', means: ['احتيال'] },
  { term: 'شَنْبُوكَة', means: ['كلمة سر'] },
];

describe('understand', () => {
  it('leaves the question alone without a vocabulary or a match', () => {
    expect(understand('Bonjour', [])).toEqual({ query: 'Bonjour', matches: [] });
    expect(understand('un mot ordinaire', VOCAB).matches).toEqual([]);
  });

  it('adds the standard words and reports the match', () => {
    const { query, matches } = understand('comment créer un Zorblak ?', VOCAB);
    expect(query).toBe('comment créer un Zorblak ? mot de passe');
    expect(matches).toEqual([{ term: 'zorblak', means: ['mot de passe'] }]);
  });

  it('matches whole words only', () => {
    expect(understand('zorblakette', VOCAB).matches).toEqual([]);
  });

  it('matches multi-word phrases only when the words are contiguous', () => {
    expect(understand('un kifa tuk par SMS', VOCAB).matches).toHaveLength(1);
    expect(understand('kifa et tuk', VOCAB).matches).toEqual([]);
  });

  it('ignores tashkeel, ta marbuta and a glued wa/fa', () => {
    expect(understand('شنبوكه قوية', VOCAB).matches.map((m) => m.term)).toEqual(['شَنْبُوكَة']);
    expect(understand('وتيكاو بالرسائل', VOCAB).matches.map((m) => m.term)).toEqual(['تيكاو']);
  });
});

describe('parseDialect', () => {
  it('accepts the shipped empty file and trims entries', () => {
    expect(parseDialect({ about: 'x', entries: [] })).toEqual([]);
    expect(parseDialect({ entries: [{ term: ' a ', means: [' b '] }] })).toEqual([{ term: 'a', means: ['b'] }]);
  });

  it.each([
    [{}, /entries/],
    [{ entries: [{ term: '', means: ['x'] }] }, /entry 1: "term"/],
    [{ entries: [{ term: 'a', means: [] }] }, /entry 1: "means"/],
    [{ entries: [{ term: 'a', means: [3] }] }, /"means"/],
    [{ entries: [{ term: 'شنبوكة', means: ['x'] }, { term: 'شَنبوكه', means: ['y'] }] }, /entry 2: .* listed twice/],
  ])('rejects %j', (raw, message) => {
    expect(() => parseDialect(raw)).toThrow(DialectFormatError);
    expect(() => parseDialect(raw)).toThrow(message);
  });
});

describe('AskQuestion with a dialect vocabulary', () => {
  const dir = join(import.meta.dirname, '..', 'content', 'docs');
  const pack = buildPack(
    readdirSync(dir)
      .filter((f) => f.endsWith('.md'))
      .map((f) => parseDoc(readFileSync(join(dir, f), 'utf8'), f)),
  );
  const ask = new AskQuestion(new MiniSearchRetriever(pack), VOCAB);

  it('finds the document through the dialect word and says what it understood', async () => {
    const answer = await ask.execute('comment créer un zorblak solide', 'fr');
    expect(answer.best?.docId).toBe('mot-de-passe-fr');
    expect(answer.understood).toEqual([{ term: 'zorblak', means: ['mot de passe'] }]);
  });

  it('works in Arabic script', async () => {
    const answer = await ask.execute('رسالة تيكاو تطلب الرمز', 'ar');
    expect(answer.best?.docId).toBe('ihtiyal-ar');
    expect(answer.understood?.[0].term).toBe('تيكاو');
  });

  it('adds nothing when no dialect word is used', async () => {
    const answer = await ask.execute('Comment créer un mot de passe solide ?', 'fr');
    expect(answer.understood).toBeUndefined();
  });
});
