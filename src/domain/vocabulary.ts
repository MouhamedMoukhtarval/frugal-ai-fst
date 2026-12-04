/**
 * Vocabularies: the words people use → the words the documents use.
 *
 * Two files share this format, { "entries": [{ "term": "...", "means": ["..."] }] }:
 *   - content/dialects/hassaniya.json, written by native speakers; the reply
 *     shows what was understood, so nobody is misled;
 *   - content/synonyms.json: abbreviations, loanwords, synonyms and
 *     cross-language words ("mdp", "باسورد", "password" → "mot de passe"),
 *     applied silently.
 *
 * A question is matched with the same processing as the search (case,
 * accents, tashkeel, letter variants, Arabic article, plural, common words
 * ignored), on whole words, phrases in order. Equivalents are added to the
 * search as alternatives: they can cover the user's word, never dilute it
 * (see conceptCoverage).
 */
import { processTerm, tokenize } from './text.ts';
import type { VocabularyEntry } from './types.ts';

export interface VocabularyMatch {
  term: string;
  means: string[];
}

export class VocabularyFormatError extends Error {}

/** Searchable words of a text, in order (duplicates kept, common words dropped). */
export function terms(text: string): string[] {
  return tokenize(text).flatMap((token) => processTerm(token) ?? []);
}

/** Validate a vocabulary file: { "entries": [{ "term": "...", "means": ["..."] }] }. */
export function parseVocabulary(raw: unknown, source = 'vocabulary file'): VocabularyEntry[] {
  const entries = (raw as { entries?: unknown })?.entries;
  if (!Array.isArray(entries)) throw new VocabularyFormatError(`${source}: "entries" must be a list`);
  const seen = new Set<string>();
  return entries.map((entry, i) => {
    const { term, means } = (entry ?? {}) as { term?: unknown; means?: unknown };
    const where = `${source}, entry ${i + 1}`;
    if (typeof term !== 'string' || !term.trim()) throw new VocabularyFormatError(`${where}: "term" must be a non-empty text`);
    if (!Array.isArray(means) || !means.length || means.some((m) => typeof m !== 'string' || !m.trim())) {
      throw new VocabularyFormatError(`${where}: "means" must be a non-empty list of texts`);
    }
    const key = terms(term).join(' ');
    if (!key) throw new VocabularyFormatError(`${where}: "${term}" only has words the search ignores (too short or too common)`);
    if (seen.has(key)) throw new VocabularyFormatError(`${where}: "${term}" is listed twice`);
    seen.add(key);
    return { term: term.trim(), means: means.map((m: string) => m.trim()) };
  });
}

/** Arabic "and"/"so" glued to the next word: وشنهو still contains شنهو. */
const CONJUNCTIONS = ['و', 'ف'];

export function sameWord(token: string, term: string): boolean {
  return token === term || CONJUNCTIONS.some((c) => token === c + term);
}

function containsPhrase(tokens: string[], phrase: string[]): boolean {
  if (!phrase.length || phrase.length > tokens.length) return false;
  for (let i = 0; i + phrase.length <= tokens.length; i++) {
    // Only the first word may carry a glued conjunction.
    if (sameWord(tokens[i], phrase[0]) && phrase.every((w, k) => k === 0 || tokens[i + k] === w)) return true;
  }
  return false;
}

/** Vocabulary entries found in the question. */
export function findTerms(question: string, entries: readonly VocabularyEntry[]): VocabularyMatch[] {
  if (!entries.length) return [];
  const tokens = terms(question);
  return entries
    .filter((entry) => containsPhrase(tokens, terms(entry.term)))
    .map((entry) => ({ term: entry.term, means: entry.means }));
}

/**
 * Share of the question's meaningful words found in a passage, in [0, 1].
 * `score(term)` is 1 for an exact match, 0.5 for a prefix/fuzzy one, 0 for none.
 * A word with vocabulary equivalents counts as covered as well as its best
 * equivalent is (all of a phrase's words averaged), so "mdp" is fully covered
 * by a passage about "mot de passe", and adding equivalents never lowers it.
 */
export function conceptCoverage(
  queryTerms: readonly string[],
  score: (term: string) => number,
  expansions: readonly VocabularyMatch[] = [],
): number {
  if (!queryTerms.length) return 0;
  const covered = queryTerms.map(score);
  for (const expansion of expansions) {
    const best = Math.max(
      0,
      ...expansion.means.map((m) => {
        const words = terms(m);
        return words.length ? words.reduce((s, w) => s + score(w), 0) / words.length : 0;
      }),
    );
    for (const word of terms(expansion.term)) {
      queryTerms.forEach((q, i) => {
        if (sameWord(q, word)) covered[i] = Math.max(covered[i], best);
      });
    }
  }
  return covered.reduce((s, c) => s + c, 0) / queryTerms.length;
}
