/**
 * Hassaniya (and any dialect) → the words the documents use.
 *
 * The documents are in Modern Standard Arabic, French and English; people
 * often ask in Hassaniya. A small vocabulary, written by native speakers in
 * content/dialects/hassaniya.json, maps Hassaniya words and phrases to their
 * standard equivalents. A question is matched with the same normalization as
 * the search (case, accents, tashkeel, alef/ya/ta-marbuta variants), on whole
 * words only, and the equivalents are added to the search. The answer then
 * says what was understood, so nobody is misled.
 */
import { normalizeText, tokenize } from './text.ts';
import type { DialectEntry } from './types.ts';

export interface DialectMatch {
  term: string;
  means: string[];
}

export class DialectFormatError extends Error {}

/** Validate the vocabulary file: { "entries": [{ "term": "...", "means": ["..."] }] }. */
export function parseDialect(raw: unknown, source = 'dialect file'): DialectEntry[] {
  const entries = (raw as { entries?: unknown })?.entries;
  if (!Array.isArray(entries)) throw new DialectFormatError(`${source}: "entries" must be a list`);
  const seen = new Set<string>();
  return entries.map((entry, i) => {
    const { term, means } = (entry ?? {}) as { term?: unknown; means?: unknown };
    const where = `${source}, entry ${i + 1}`;
    if (typeof term !== 'string' || !term.trim()) throw new DialectFormatError(`${where}: "term" must be a non-empty text`);
    if (!Array.isArray(means) || !means.length || means.some((m) => typeof m !== 'string' || !m.trim())) {
      throw new DialectFormatError(`${where}: "means" must be a non-empty list of texts`);
    }
    const key = words(term).join(' ');
    if (seen.has(key)) throw new DialectFormatError(`${where}: "${term}" is listed twice`);
    seen.add(key);
    return { term: term.trim(), means: means.map((m: string) => m.trim()) };
  });
}

const words = (text: string): string[] => tokenize(normalizeText(text));

/** Arabic "and"/"so" glued to the next word: وشنهو still contains شنهو. */
const CONJUNCTIONS = ['و', 'ف'];

function sameWord(token: string, term: string): boolean {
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

/** The question plus the standard words for every dialect term found in it. */
export function understand(question: string, entries: readonly DialectEntry[]): { query: string; matches: DialectMatch[] } {
  if (!entries.length) return { query: question, matches: [] };
  const tokens = words(question);
  const matches = entries
    .filter((entry) => containsPhrase(tokens, words(entry.term)))
    .map((entry) => ({ term: entry.term, means: entry.means }));
  const query = matches.length ? `${question} ${matches.flatMap((m) => m.means).join(' ')}` : question;
  return { query, matches };
}
