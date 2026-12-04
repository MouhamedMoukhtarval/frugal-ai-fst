import type { Chunk, ExampleQuestion, KnowledgePack, Lang } from './types.ts';

export interface Topic {
  docId: string;
  title: string;
  lang: Lang;
}

/** Read-only view over a loaded pack: topics and document lookup. */
export class KnowledgeBase {
  readonly version: string;
  readonly #firstChunkByDoc = new Map<string, Chunk>();
  readonly #chunksByDoc = new Map<string, Chunk[]>();
  readonly #examples: ExampleQuestion[];

  constructor(pack: KnowledgePack) {
    this.version = pack.version;
    this.#examples = pack.examples ?? [];
    for (const chunk of pack.chunks) {
      if (!this.#firstChunkByDoc.has(chunk.docId)) this.#firstChunkByDoc.set(chunk.docId, chunk);
      this.#chunksByDoc.set(chunk.docId, [...(this.#chunksByDoc.get(chunk.docId) ?? []), chunk]);
    }
  }

  get docCount(): number {
    return this.#firstChunkByDoc.size;
  }

  /** Topics in the given language; all topics if none exist in it. */
  topics(lang: Lang): Topic[] {
    const all = [...this.#firstChunkByDoc.values()].map(({ docId, title, lang }) => ({
      docId,
      title,
      lang,
    }));
    const inLang = all.filter((t) => t.lang === lang);
    return inLang.length ? inLang : all;
  }

  /** Example questions in the given language (none if the content has none in it). */
  examples(lang: Lang, limit = 3): ExampleQuestion[] {
    return this.#examples.filter((e) => e.lang === lang).slice(0, limit);
  }

  firstChunk(docId: string): Chunk | undefined {
    return this.#firstChunkByDoc.get(docId);
  }

  /** Every passage of a document, in document order (empty if unknown). */
  chunks(docId: string): Chunk[] {
    return this.#chunksByDoc.get(docId) ?? [];
  }
}
