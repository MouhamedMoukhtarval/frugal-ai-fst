import type { KnowledgePack, Lang, RetrievalHit } from './types.ts';

/** Where the knowledge pack comes from (HTTP + service worker cache, teammate API, ...). */
export interface KnowledgeSource {
  load(): Promise<KnowledgePack>;
}

export interface SearchOptions {
  /** Interface language: passages in it are preferred on ties. */
  lang: Lang;
  limit: number;
}

/**
 * Strategy for finding passages. Keyword search today; semantic search or a
 * local model can be added as other implementations without touching the UI.
 * Hits are ranked best first.
 */
export interface Retriever {
  search(query: string, options: SearchOptions): Promise<RetrievalHit[]>;
}

export type RetrieverFactory = (pack: KnowledgePack) => Retriever;

export interface ConnectivityMonitor {
  isOnline(): boolean;
  /** Returns an unsubscribe function. */
  subscribe(listener: (online: boolean) => void): () => void;
}
