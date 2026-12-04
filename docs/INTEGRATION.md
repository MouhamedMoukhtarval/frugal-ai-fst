# Integrating Dalil into the national challenge app

Dalil ships as one script plus a `knowledge/` folder. It is a standard Web Component (`<dalil-assistant>`) with Shadow DOM, so it works the same in plain HTML, React, Vue, Angular or Svelte. Its styles never leak into your page, and your page's styles do not break it.

## 1. Build

```bash
npm install
npm run build:embed      # → dist-embed/
npm run preview:embed    # optional: http://localhost:4174/demo.html
```

`dist-embed/` contains:

| File | What it is |
|---|---|
| `dalil.js` | Classic script (IIFE, 121.3 KB, 38.5 KB gzip). Defines `<dalil-assistant>` and the global `Dalil`. |
| `dalil.mjs` | Same code as an ES module, for bundlers. |
| `knowledge/` | `manifest.json` + one file per document. **Must stay next to `dalil.js`.** |
| `demo.html` | A working host page example. |

## 2. Add it to the app

Copy `dist-embed/` into the app's static folder (for example `public/dalil/`), then:

```html
<script src="/dalil/dalil.js" defer></script>

<dalil-assistant heading-level="2" style="height: 600px"></dalil-assistant>
```

That is all. The element loads the documents from `/dalil/knowledge/` (next to the script), saves them in IndexedDB, and answers offline from then on.

**The host decides the size.** Give the element a height (or put it in a flex/grid cell that has one); it scrolls inside itself.

### React / Vue / other frameworks

Load the script once in `index.html`, then render the tag like any element. Elements that a framework adds later work automatically.

```jsx
function Assistant() {
  const ref = useRef(null);
  useEffect(() => {
    const onAnswer = (e) => console.log(e.detail);
    ref.current.addEventListener('dalil:answer', onAnswer);
    return () => ref.current?.removeEventListener('dalil:answer', onAnswer);
  }, []);
  return <dalil-assistant ref={ref} heading-level="2" style={{ height: 600 }} />;
}
```

If you `import` `dalil.mjs` through a bundler instead, the script's own URL is not known: set `manifest-url` (see below).

## 3. Attributes

| Attribute | Default | Effect |
|---|---|---|
| `lang` | element's or page's `lang`, then browser | `fr`, `ar` or `en` (`fr-FR`, `ar-MR` work too). The user's own choice in the widget wins afterwards. |
| `manifest-url` | `knowledge/manifest.json` next to the script | Where to load the content from (relative to the page). |
| `heading-level` | `1` | Level of Dalil's title. Use `2` when the host page already has an `h1`. Inner headings follow (+1, +2). |
| `shortcut` | off | When present, pressing `/` anywhere on the page focuses Dalil's question box. Leave it off if the host uses `/`. |
| `sky` | the device's clock | `dawn`, `day`, `dusk` or `night` fixes the horizon glow of the night sky (e.g. for a demo). |
| `room` | whole museum | The museum room the visitor is in (an id of `rooms` in `manifest.json`). Its exhibits answer first; if only another room answers, Dalil shows that answer with the note « Pas dans cette salle… » and the event gives `otherRoom`. Change it at any time as the visitor moves. |

## 4. Talking to Dalil from the host

```js
const dalil = document.querySelector('dalil-assistant');

// Ask a question programmatically (e.g. from a "Help" button on a page of the app).
dalil.ask('Comment créer un mot de passe solide ?');

// Open an exhibit card (all its sections), e.g. from an exhibit page or a QR code.
// Waits for the documents; false if they could not load or the id does not exist.
const opened = await dalil.show('paiement-mobile-fr');

// The visitor walks into another room.
dalil.setAttribute('room', 'living-planet');

// Ready: documents are loaded and searchable.
dalil.addEventListener('dalil:ready', (e) => {
  // e.detail = { lang: 'fr', docCount: 11 }
});

// Every answer (including "no reliable answer").
dalil.addEventListener('dalil:answer', (e) => {
  // e.detail = { question, kind: 'answer' | 'partial' | 'unknown',
  //              docId, title, source, confidence,
  //              exhibit: { id, room, kind: 'real' | 'imagined' | 'guide', year } | null,
  //              otherRoom: room id when the answer comes from another room, else null }
});
```

The rooms (`id`, `title.fr/ar/en`, `order`) are in `knowledge/manifest.json`, field `rooms`.

**QR codes.** In the standalone app, `?exhibit=<id>` opens a card and `?room=<id>` places the visitor in a room, e.g. `https://…/dalil/?room=living-planet&exhibit=great-green-wall-fr`. In the museum app, read your own URL and call `show()`.

**Mémoire 2046** does all of this in `src/components/DalilGuide.tsx` (branch `dalil-guide`): exhibit ids are the museum's slugs plus the language (`great-green-wall-fr`), rooms are its hall slugs.

Both events bubble and cross the Shadow DOM boundary, so you can also listen on `document`.
`Dalil.version` gives the bundle version.

## 5. Matching the app's look

Override Dalil's design tokens on the element. Everything else (contrast modes, dark mode, RTL) keeps working.

```css
dalil-assistant {
  --dl-action-bg: #0f5e57;        /* send button, selected choices */
  --dl-action-bg-hover: #0b4843;
  --dl-action-text: #ffffff;
  --dl-radius-card: 12px;
}
```

Check that the colour you pick for `--dl-action-bg` keeps at least 4.5:1 contrast with `--dl-action-text`.

## 6. Offline: what the host must do

Dalil does **not** register a service worker, so it never conflicts with the app's own.

- **Documents**: stored in IndexedDB by Dalil itself. Nothing to do.
- **The script** (`dalil.js`): add it to the app's service worker precache (for example `globPatterns` in Workbox / vite-plugin-pwa). Otherwise the browser's HTTP cache is the only thing serving it offline.
- **Do not precache `knowledge/`**: Dalil downloads only the documents that changed (the manifest is checked with `no-cache`), so precaching would download everything twice.

## 7. Replacing the content

For Mémoire 2046: `npm run import:museum -- <memoire2046>` (regenerates the exhibit cards and rooms from the museum's data), `npm run build:embed`, then `npm run export:museum -- <memoire2046>`. For other content, write Markdown files in `content/docs/` (format in the README, "Content" section: each exhibit has a `room`, a `kind` and a `year`; rooms are listed in `content/rooms.json`, and `manifest.json` publishes them for the host), then run `npm run build:embed` and copy `dist-embed/` again. Users online download only the changed documents on their next visit.

## 8. Content Security Policy

If the app sends a strict CSP:

- `script-src` must allow the URL of `dalil.js`;
- `style-src` must allow `'unsafe-inline'`, because the styles are a `<style>` element inside the Shadow DOM;
- `connect-src` must allow the `knowledge/` URL.

## Checklist

- [ ] `dalil.js` and `knowledge/` served from the same folder (or `manifest-url` set).
- [ ] The element has a height.
- [ ] `heading-level="2"` if the page has its own `h1`.
- [ ] `dalil.js` added to the app's service worker precache.
- [ ] Tested once online, then in airplane mode.
