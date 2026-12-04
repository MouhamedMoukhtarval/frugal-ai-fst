import MiniSearch from 'minisearch';
import type { Retriever, SearchOptions } from '../domain/ports.ts';
import { processTerm, queryTerms, tokenize } from '../domain/text.ts';
import { conceptCoverage } from '../domain/vocabulary.ts';
import type { Chunk, KnowledgePack, RetrievalHit } from '../domain/types.ts';

/** Prefer passages in the interface language when scores are close. */
/** Weight of a word that only comes from a vocabulary equivalent. */
const EXPANSION_BOOST = 0.5;
const SAME_LANG_BOOST = 1.25;

/**
 * Keyword retrieval (BM25-like ranking) with fuzzy and prefix matching.
 * ~7 KB of code, no model download, works on any device.
 */
export class MiniSearchRetriever implements Retriever {
  readonly #index: MiniSearch<Chunk>;
  readonly #chunks = new Map<string, Chunk>();

  constructor(pack: KnowledgePack) {
    this.#index = new MiniSearch<Chunk>({
      fields: ['title', 'heading', 'text', 'tags'],
      storeFields: ['lang', 'room'],
      tokenize,
      processTerm,
      extractField: (doc, field) =>
        field === 'tags' ? doc.tags.join(' ') : String(doc[field as keyof Chunk] ?? ''),
      searchOptions: {
        boost: { title: 2.5, tags: 2, heading: 1.5 },
        prefix: (term) => term.length >= 4,
        fuzzy: (term) => (term.length >= 5 ? 0.2 : false),
        combineWith: 'OR',
      },
    });
    this.#index.addAll(pack.chunks);
    for (const chunk of pack.chunks) this.#chunks.set(chunk.id, chunk);
  }

  async search(query: string, { lang, limit, expansions = [], room }: SearchOptions): Promise<RetrievalHit[]> {
    const terms = queryTerms(query);
    if (!terms.length) return [];

    // Equivalents are searched as extra words; coverage still counts the user's words only.
    const text = [query, ...expansions.flatMap((e) => e.means)].join(' ');
    const own = new Set(terms);
    const results = this.#index.search(text, {
      boostDocument: (_id, _term, stored) => (stored?.lang === lang ? SAME_LANG_BOOST : 1),
      // An equivalent helps find a passage but weighs less than the user's own words.
      boostTerm: (term) => (own.has(term) ? 1 : EXPANSION_BOOST),
      ...(room ? { filter: (result) => result.room === room } : {}),
    });

    const hits: RetrievalHit[] = [];
    for (const result of results.slice(0, limit)) {
      const chunk = this.#chunks.get(String(result.id));
      if (!chunk) continue;
      const exact = new Set(result.terms);
      const matched = new Set(result.queryTerms);
      const score = (term: string) => (exact.has(term) ? 1 : matched.has(term) ? 0.5 : 0);
      // Words found in this section's own heading or text (exact, or as a prefix of one).
      const inSection = Object.entries(result.match as Record<string, string[]>)
        .filter(([, fields]) => fields.includes('text') || fields.includes('heading'))
        .map(([docTerm]) => docTerm);
      const sectionScore = (term: string) =>
        inSection.includes(term) ? 1 : inSection.some((d) => d.startsWith(term)) ? 0.5 : 0;
      hits.push({
        chunk,
        score: result.score,
        confidence: conceptCoverage(terms, score, expansions),
        sectionConfidence: conceptCoverage(terms, sectionScore, expansions),
      });
    }
    return hits;
  }
}

export const createMiniSearchRetriever = (pack: KnowledgePack): Retriever =>
  new MiniSearchRetriever(pack);
