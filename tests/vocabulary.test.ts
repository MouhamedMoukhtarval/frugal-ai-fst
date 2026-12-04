import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AskQuestion } from '../src/application/ask-question.ts';
import { conceptCoverage, findTerms, parseVocabulary, VocabularyFormatError } from '../src/domain/vocabulary.ts';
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

const found = (q: string) => findTerms(q, VOCAB).map((m) => m.term);

describe('findTerms', () => {
  it('finds nothing without a vocabulary or a match', () => {
    expect(findTerms('Bonjour', [])).toEqual([]);
    expect(found('un mot ordinaire')).toEqual([]);
  });

  it('reports the matched entry with its equivalents', () => {
    expect(findTerms('comment créer un Zorblak ?', VOCAB)).toEqual([{ term: 'zorblak', means: ['mot de passe'] }]);
  });

  it('matches whole words only, plurals included', () => {
    expect(found('zorblakette')).toEqual([]);
    expect(found('mes zorblaks')).toEqual(['zorblak']);
  });

  it('matches phrases only when the words are in order, common words ignored', () => {
    expect(found('un kifa tuk par SMS')).toEqual(['kifa tuk']);
    expect(found('kifa et tuk')).toEqual(['kifa tuk']);
    expect(found('tuk kifa')).toEqual([]);
  });

  it('ignores tashkeel, ta marbuta, the article and a glued wa/fa', () => {
    expect(found('شنبوكه قوية')).toEqual(['شَنْبُوكَة']);
    expect(found('الشنبوكة')).toEqual(['شَنْبُوكَة']);
    expect(found('وتيكاو بالرسائل')).toEqual(['تيكاو']);
  });
});

describe('conceptCoverage', () => {
  const scores: Record<string, number> = { mot: 1, passe: 1, solide: 1 };
  const score = (t: string) => scores[t] ?? 0;

  it('is the share of query words found', () => {
    expect(conceptCoverage(['zorblak', 'solide'], score)).toBe(0.5);
  });

  it('counts a word as covered by its equivalent, without diluting the score', () => {
    const expansion = [{ term: 'zorblak', means: ['mot de passe'] }];
    expect(conceptCoverage(['zorblak', 'solide'], score, expansion)).toBe(1);
  });

  it('takes the best of several equivalents and averages a phrase', () => {
    const half = { mot: 1 } as Record<string, number>;
    const expansion = [{ term: 'zorblak', means: ['inconnu', 'mot de passe'] }];
    expect(conceptCoverage(['zorblak'], (t) => half[t] ?? 0, expansion)).toBe(0.5);
  });

  it('never lowers coverage', () => {
    const expansion = [{ term: 'solide', means: ['inconnu'] }];
    expect(conceptCoverage(['solide'], score, expansion)).toBe(1);
  });
});

describe('parseVocabulary', () => {
  it('accepts the shipped empty file and trims entries', () => {
    expect(parseVocabulary({ about: 'x', entries: [] })).toEqual([]);
    expect(parseVocabulary({ entries: [{ term: ' abc ', means: [' b '] }] })).toEqual([{ term: 'abc', means: ['b'] }]);
  });

  it.each([
    [{}, /entries/],
    [{ entries: [{ term: '', means: ['x'] }] }, /entry 1: "term"/],
    [{ entries: [{ term: 'a', means: [] }] }, /entry 1: "means"/],
    [{ entries: [{ term: 'a', means: [3] }] }, /"means"/],
    [{ entries: [{ term: 'شنبوكة', means: ['x'] }, { term: 'شَنبوكه', means: ['y'] }] }, /entry 2: .* listed twice/],
    [{ entries: [{ term: 'de la', means: ['x'] }] }, /entry 1: .* ignores/],
  ])('rejects %j', (raw, message) => {
    expect(() => parseVocabulary(raw)).toThrow(VocabularyFormatError);
    expect(() => parseVocabulary(raw)).toThrow(message);
  });
});

describe('AskQuestion with vocabularies', () => {
  const dir = join(import.meta.dirname, '..', 'content', 'docs');
  const pack = buildPack(
    readdirSync(dir)
      .filter((f) => f.endsWith('.md'))
      .map((f) => parseDoc(readFileSync(join(dir, f), 'utf8'), f)),
  );
  const ask = new AskQuestion(new MiniSearchRetriever(pack), { dialect: VOCAB });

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

  it('applies synonyms silently: found, but not reported as Hassaniya', async () => {
    const silent = new AskQuestion(new MiniSearchRetriever(pack), { synonyms: VOCAB });
    const answer = await silent.execute('comment créer un zorblak solide', 'fr');
    expect(answer.best?.docId).toBe('mot-de-passe-fr');
    expect(answer.understood).toBeUndefined();
  });

  it('keeps full confidence when the dialect word is the only unknown one', async () => {
    const plain = await ask.execute('créer un mot de passe solide', 'fr');
    const dialect = await ask.execute('créer un zorblak solide', 'fr');
    expect(dialect.confidence).toBeCloseTo(plain.confidence, 5);
  });

  it('adds nothing when no dialect word is used', async () => {
    const answer = await ask.execute('Comment créer un mot de passe solide ?', 'fr');
    expect(answer.understood).toBeUndefined();
  });
});
