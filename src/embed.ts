/**
 * Embed build entry (dist-embed/dalil.js and dalil.mjs).
 *
 * Load it once and every <dalil-assistant> on the page works, including
 * elements a framework (React, Vue, ...) adds later. It does not register a
 * service worker, so it never conflicts with the host app's own; documents
 * stay available offline through IndexedDB.
 *
 *   <script src="/dalil/dalil.js" defer></script>
 *   <dalil-assistant heading-level="2" style="height: 600px"></dalil-assistant>
 *
 * Attributes: lang (fr | ar | en), manifest-url, heading-level (1-5), shortcut, sky, room.
 * Events: dalil:ready, dalil:answer. Methods: element.ask(question), element.show(exhibitId).
 */
import { createDalilStore } from './composition.ts';
import { DalilAssistant } from './ui/dalil-assistant.ts';

const TAG = 'dalil-assistant';

/**
 * Where this script was loaded from: the knowledge/ folder ships next to it.
 * Known for a classic <script>; when bundled as a module, set manifest-url.
 */
const scriptUrl: string | null = (document.currentScript as HTMLScriptElement | null)?.src ?? null;
const scriptBase: string = scriptUrl ?? document.baseURI;

DalilAssistant.storeFactory = (element) => {
  const attr = element.getAttribute('manifest-url');
  const store = createDalilStore({
    // An explicit manifest-url is relative to the page; the default is relative to this script.
    manifestUrl: attr ? new URL(attr, document.baseURI) : new URL('knowledge/manifest.json', scriptBase),
    // The element's lang, else the nearest ancestor's (the host page's <html lang>).
    lang: element.closest('[lang]')?.getAttribute('lang'),
    codeUrl: scriptUrl,
  });
  // Caching dalil.js itself is the host's job (its service worker or HTTP cache, see
  // docs/INTEGRATION.md); "offline ready" then only waits for the documents.
  store.setOfflineReady(true);
  void store.init();
  return store;
};

if (!customElements.get(TAG)) customElements.define(TAG, DalilAssistant);

export { createDalilStore, DalilAssistant };
export const version = __DALIL_VERSION__;
