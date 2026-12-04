/**
 * Standalone app entry: one full-page <dalil-assistant>, plus the service
 * worker that caches the app shell for offline use.
 */
import { registerSW } from 'virtual:pwa-register';
import { createDalilStore } from './composition.ts';
import { DalilAssistant } from './ui/dalil-assistant.ts';

const TAG = 'dalil-assistant';
if (!customElements.get(TAG)) customElements.define(TAG, DalilAssistant);

const element = document.querySelector<DalilAssistant>(TAG);
if (!element) throw new Error(`<${TAG}> not found in the page`);

// Demo helpers: ?sky=dawn|day|dusk|night shows one scenery (the element validates the value);
// ?room=<id> places the visitor in a museum room; ?exhibit=<id> opens an exhibit card (QR codes).
const params = new URLSearchParams(location.search);
const sky = params.get('sky');
if (sky) element.setAttribute('sky', sky);
const room = params.get('room');
if (room) element.setAttribute('room', room);
const exhibit = params.get('exhibit');

const store = createDalilStore({
  manifestUrl: new URL(
    element.getAttribute('manifest-url') ?? `${import.meta.env.BASE_URL}knowledge/manifest.json`,
    document.baseURI,
  ),
  lang: element.getAttribute('lang'),
  // The built bundle's own URL: the "Mesures" panel reads its real size.
  codeUrl: import.meta.url,
});
element.store = store;
void store.init();
if (exhibit) void element.show(exhibit);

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
