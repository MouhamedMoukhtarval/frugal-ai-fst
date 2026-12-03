import MiniSearch from 'minisearch';
import type { Retriever, SearchOptions } from '../domain/ports.ts';
import { processTerm, queryTerms, tokenize } from '../domain/text.ts';
import type { Chunk, KnowledgePack, RetrievalHit } from '../domain/types.ts';

/** Prefer passages in the interface language when scores are close. */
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
      storeFields: ['lang'],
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

  async search(query: string, { lang, limit }: SearchOptions): Promise<RetrievalHit[]> {
    const terms = queryTerms(query);
    if (!terms.length) return [];

    const results = this.#index.search(query, {
      boostDocument: (_id, _term, stored) => (stored?.lang === lang ? SAME_LANG_BOOST : 1),
    });

    const hits: RetrievalHit[] = [];
    for (const result of results.slice(0, limit)) {
      const chunk = this.#chunks.get(String(result.id));
      if (!chunk) continue;
      const exact = new Set(result.terms);
      const matched = new Set(result.queryTerms);
      const covered = terms.reduce(
        (sum, term) => sum + (exact.has(term) ? 1 : matched.has(term) ? 0.5 : 0),
        0,
      );
      hits.push({ chunk, score: result.score, confidence: covered / terms.length });
    }
    return hits;
  }
}

export const createMiniSearchRetriever = (pack: KnowledgePack): Retriever =>
  new MiniSearchRetriever(pack);
