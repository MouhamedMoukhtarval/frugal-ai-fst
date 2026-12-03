/**
 * Composition root: the only module that knows every concrete adapter.
 * Used by both the standalone app (main.ts) and the embed build (embed.ts).
 * Swap an adapter here (e.g. a KnowledgeRemote reading the national
 * challenge app's API) without touching the domain or the UI.
 */
import { AssistantStore } from './application/assistant-store.ts';
import { BrowserConnectivity } from './infrastructure/browser-connectivity.ts';
import { BrowserMetrics } from './infrastructure/browser-metrics.ts';
import { BrowserShare } from './infrastructure/browser-share.ts';
import { BrowserSpeech } from './infrastructure/browser-speech.ts';
import { HttpKnowledgeRemote } from './infrastructure/http-knowledge-remote.ts';
import { IndexedDbKnowledgeCache } from './infrastructure/indexeddb-knowledge-cache.ts';
import { LocalStoragePreferences } from './infrastructure/local-storage-preferences.ts';
import { LocalStorageStats } from './infrastructure/local-storage-stats.ts';
import { createMiniSearchRetriever } from './infrastructure/minisearch-retriever.ts';
import { detectLang } from './ui/i18n.ts';

export interface DalilOptions {
  /** Absolute URL of knowledge/manifest.json. */
  manifestUrl: URL;
  /** Preferred language (fr | ar | en); otherwise the browser's. */
  lang?: string | null;
  /** URL of the script holding the app code, for the "Mesures" panel (null if unknown). */
  codeUrl?: string | null;
}

export function createDalilStore({ manifestUrl, lang, codeUrl = null }: DalilOptions): AssistantStore {
  return new AssistantStore(
    {
      remote: new HttpKnowledgeRemote(manifestUrl),
      cache: new IndexedDbKnowledgeCache(),
      createRetriever: createMiniSearchRetriever,
      connectivity: new BrowserConnectivity(),
      stats: new LocalStorageStats(),
      preferences: new LocalStoragePreferences(),
      speech: BrowserSpeech.isSupported() ? new BrowserSpeech() : null,
      share: new BrowserShare(),
      metrics: new BrowserMetrics(codeUrl),
    },
    detectLang(lang),
  );
}
