import type { FootprintTotals } from './footprint.ts';
import type { Preferences } from './preferences.ts';
import type {
  DocBundle,
  ExampleQuestion,
  KnowledgeManifest,
  KnowledgePack,
  Lang,
  ManifestEntry,
  RetrievalHit,
  StoredKnowledge,
} from './types.ts';

/** Where published content comes from (HTTP today; could be the national app's API). */
export interface KnowledgeRemote {
  fetchManifest(): Promise<KnowledgeManifest>;
  fetchDoc(entry: ManifestEntry): Promise<DocBundle>;
}

export interface CacheChange {
  put: DocBundle[];
  remove: string[];
  meta: { version: string; order: string[]; examples: ExampleQuestion[]; syncedAt: string };
}

/** Content kept on the device between visits. `save` must be all-or-nothing. */
export interface KnowledgeCache {
  load(): Promise<StoredKnowledge | null>;
  save(change: CacheChange): Promise<void>;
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

/** Where the running footprint totals are kept between visits. */
export interface StatsRepository {
  load(): FootprintTotals | null;
  save(totals: FootprintTotals): void;
}

/** Display preferences kept between visits. */
export interface PreferencesRepository {
  load(): Preferences;
  save(preferences: Preferences): void;
}

export interface ConnectivityMonitor {
  isOnline(): boolean;
  /** Returns an unsubscribe function. */
  subscribe(listener: (online: boolean) => void): () => void;
}
