import type { FootprintTotals } from './footprint.ts';
import type { RuntimeSnapshot } from './measures.ts';
import type { Preferences } from './preferences.ts';
import type { VoiceMap } from './speech.ts';
import type {
  VocabularyEntry,
  DocBundle,
  ExampleQuestion,
  KnowledgeManifest,
  KnowledgePack,
  Lang,
  ManifestEntry,
  RetrievalHit,
  StoredKnowledge,
} from './types.ts';
import type { VocabularyMatch } from './vocabulary.ts';

/** Where published content comes from (HTTP today; could be the national app's API). */
export interface KnowledgeRemote {
  fetchManifest(): Promise<KnowledgeManifest>;
  fetchDoc(entry: ManifestEntry): Promise<DocBundle>;
}

export interface CacheChange {
  put: DocBundle[];
  remove: string[];
  meta: { version: string; order: string[]; examples: ExampleQuestion[]; dialect?: VocabularyEntry[]; synonyms?: VocabularyEntry[]; syncedAt: string };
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
  /** Vocabulary equivalents found in the query: searched too, scored as alternatives. */
  expansions?: VocabularyMatch[];
  /** Only passages of this museum room. */
  room?: string;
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

/** Read-aloud with the device's own voices (no download, no server). */
export interface SpeechSynthesizer {
  /** Best voice per language right now. */
  voices(): VoiceMap;
  /** Voices often load after start-up; returns an unsubscribe function. */
  onVoicesChanged(listener: () => void): () => void;
  /** Read the parts in order; stops anything already playing. `onDone` runs once at the end. */
  speak(parts: string[], lang: Lang, onDone: () => void): void;
  stop(): void;
}

/** Hand a text to the phone: the system share sheet, or the clipboard. */
export interface ShareTarget {
  /** True when the device offers its own share sheet (WhatsApp, SMS, Bluetooth...). */
  canShareNative(): boolean;
  /** Resolves false when the user closes the sheet without sharing. */
  shareNative(text: string, title: string): Promise<boolean>;
  copy(text: string): Promise<boolean>;
}

/** Live readings from the runtime (timers, resource timing, storage, device). */
export interface RuntimeMetrics {
  /** Milliseconds since the page started (same clock as answer timings). */
  now(): number;
  /** Network requests that started between two `now()` readings. */
  requestsBetween(start: number, end: number): number;
  snapshot(): Promise<RuntimeSnapshot>;
}
