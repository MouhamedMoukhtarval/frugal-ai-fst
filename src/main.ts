/**
 * Composition root: the only file that knows every concrete adapter.
 * Swap an adapter here (e.g. a KnowledgeSource reading the national
 * challenge app's API) without touching the domain or the UI.
 */
import { registerSW } from 'virtual:pwa-register';
import { AssistantStore } from './application/assistant-store.ts';
import { BrowserConnectivity } from './infrastructure/browser-connectivity.ts';
import { HttpKnowledgeSource } from './infrastructure/http-knowledge-source.ts';
import { createMiniSearchRetriever } from './infrastructure/minisearch-retriever.ts';
import { DalilAssistant } from './ui/dalil-assistant.ts';
import { detectLang } from './ui/i18n.ts';

const TAG = 'dalil-assistant';
if (!customElements.get(TAG)) customElements.define(TAG, DalilAssistant);

const element = document.querySelector<DalilAssistant>(TAG);
if (!element) throw new Error(`<${TAG}> not found in the page`);

const packUrl =
  element.getAttribute('pack-url') ?? `${import.meta.env.BASE_URL}knowledge/pack.json`;

const store = new AssistantStore(
  {
    source: new HttpKnowledgeSource(packUrl),
    createRetriever: createMiniSearchRetriever,
    connectivity: new BrowserConnectivity(),
  },
  detectLang(element.getAttribute('lang')),
);
element.store = store;
void store.init();

// Offline support: the service worker precaches the app and the pack.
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
