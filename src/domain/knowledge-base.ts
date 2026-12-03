import type { Chunk, KnowledgePack, Lang } from './types.ts';

export interface Topic {
  docId: string;
  title: string;
  lang: Lang;
}

/** Read-only view over a loaded pack: topics and document lookup. */
export class KnowledgeBase {
  readonly version: string;
  readonly #firstChunkByDoc = new Map<string, Chunk>();

  constructor(pack: KnowledgePack) {
    this.version = pack.version;
    for (const chunk of pack.chunks) {
      if (!this.#firstChunkByDoc.has(chunk.docId)) this.#firstChunkByDoc.set(chunk.docId, chunk);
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

  firstChunk(docId: string): Chunk | undefined {
    return this.#firstChunkByDoc.get(docId);
  }
}
