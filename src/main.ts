/**
 * Composition root: the only file that knows every concrete adapter.
 * Swap an adapter here (e.g. a KnowledgeRemote reading the national
 * challenge app's API) without touching the domain or the UI.
 */
import { registerSW } from 'virtual:pwa-register';
import { AssistantStore } from './application/assistant-store.ts';
import { BrowserConnectivity } from './infrastructure/browser-connectivity.ts';
import { HttpKnowledgeRemote } from './infrastructure/http-knowledge-remote.ts';
import { IndexedDbKnowledgeCache } from './infrastructure/indexeddb-knowledge-cache.ts';
import { LocalStoragePreferences } from './infrastructure/local-storage-preferences.ts';
import { LocalStorageStats } from './infrastructure/local-storage-stats.ts';
import { createMiniSearchRetriever } from './infrastructure/minisearch-retriever.ts';
import { DalilAssistant } from './ui/dalil-assistant.ts';
import { detectLang } from './ui/i18n.ts';

const TAG = 'dalil-assistant';
if (!customElements.get(TAG)) customElements.define(TAG, DalilAssistant);

const element = document.querySelector<DalilAssistant>(TAG);
if (!element) throw new Error(`<${TAG}> not found in the page`);

const manifestUrl = new URL(
  element.getAttribute('manifest-url') ?? `${import.meta.env.BASE_URL}knowledge/manifest.json`,
  document.baseURI,
);

const store = new AssistantStore(
  {
    remote: new HttpKnowledgeRemote(manifestUrl),
    cache: new IndexedDbKnowledgeCache(),
    createRetriever: createMiniSearchRetriever,
    connectivity: new BrowserConnectivity(),
    stats: new LocalStorageStats(),
    preferences: new LocalStoragePreferences(),
  },
  detectLang(element.getAttribute('lang')),
);
element.store = store;
void store.init();

// Offline support: the service worker precaches the app shell; documents
// live in IndexedDB and are synced by the store.
if ('serviceWorker' in navigator) {
  if (navigator.serviceWorker.controller) store.setOfflineReady(true);
  registerSW({
    immediate: true,
    onOfflineReady: () => store.setOfflineReady(true),
    onRegisteredSW: (_url, registration) => {
      if (registration?.active) store.setOfflineReady(true);
    },
  });
}
