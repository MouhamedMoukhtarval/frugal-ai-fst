# Dalil — دليل

A frugal, offline-first assistant for the **Frugal AI Challenge 2026** (Nuit de l'Info, FST — Université de Nouakchott).

**National subject:** Dalil is the standalone offline guide of **Mémoire 2046**, *le musée des réussites de l'Humanité, 2006–2046* (another team's app). It answers visitors' questions about the museum's 48 exhibits in French, Arabic and English, even where there is no connection.

Dalil answers questions from documents stored on the device, **always cites its source**, works **without internet** after the first visit, and **says when it does not know** instead of inventing an answer. No server, no model download, no tracking.

## Run it

Requires Node 24+ (the build script uses Node's native TypeScript support).

```bash
npm install
npm run dev        # dev server (service worker disabled in dev)
npm run build      # knowledge pack + typecheck + production build in dist/
npm run preview    # serve dist/ on http://localhost:4173 (offline mode works here)
npm test           # unit + end-to-end search tests
npm run lint
```

Copy `.env.example` to `.env` and set `BASE_PATH` only if the app is served under a sub-path.

**Deploy:** `.github/workflows/deploy.yml` publishes to GitHub Pages on every push to `main` (lint, tests and build gate it; the sub-path is set automatically and offline mode works under it). One-time setup: *Settings → Pages → Source: GitHub Actions*.

**Demo:** [docs/DEMO.md](docs/DEMO.md) has the 5-minute jury script, likely questions and the low-end phone check. Add `?sky=dawn|day|dusk|night` to the URL to show one sky.

## Demo scenario (online, then offline)

1. `npm run build && npm run preview`, open http://localhost:4173.
2. Wait for the indicator **"Connecté. Fonctionne aussi hors ligne."**
3. Ask *"Comment créer un mot de passe solide ?"* → answer with source and time.
4. Turn the network off (DevTools → Network → Offline, or airplane mode) and reload.
5. Indicator shows **"Hors ligne. Les réponses viennent de cet appareil."** Ask again: same answers.
6. Museum: ask *"la Grande Muraille verte"* → the exhibit card with its source (UNCCD); ask *"le sanctuaire des océans"* → shown with « Souvenir du futur, imaginé (2036) ». `?exhibit=great-green-wall-fr` opens a card directly (for a QR code next to the exhibit).
7. Ask *"Quelle est la capitale du Japon ?"* → honest "no reliable answer" plus topic suggestions.
8. Switch to **العربية**: right-to-left layout; ask *"كيف أتعرف على رسائل الاحتيال؟"*.
9. Content update: edit one file in `content/docs/`, run `npm run build`, reload online. The line under the question box shows *"1 document mis à jour : 1,9 ko téléchargés sur 19 ko."*

## Measured footprint (current build)

| Item | Size / time |
|---|---|
| App JavaScript (incl. CSS, 3 languages) | 125.0 KB (40.1 KB gzip) |
| App shell cached by the service worker | 129 KB |
| Embed script for the host app (`dalil.js`) | 121.3 KB (38.5 KB gzip) |
| Documents (203: 144 museum cards + 59 guides) + manifest (49 synonyms, 9 rooms) | 250.3 KB + 36.3 KB (≈ 65 KB + 10 KB compressed, downloaded once) |
| Content check when nothing changed | manifest only (304 revalidation), 0 document files |
| Update after editing one document | 1 file, 1.9 KB of 19 KB |
| Icons and images | inline SVG + CSS motif, no image files |
| Fonts downloaded | 0 (device fonts) |
| Answer time | ~1–4 ms on a laptop |

## Low-end phone, simulated

`scripts/measure-low-end.mjs` drives Chrome as a cheap Android phone: **CPU 6× slower, slow 3G (400 ms round trip, 400 kbit/s), 360×640 screen**. Three runs, Chrome 157 (median run in [`docs/measurements/simulated-low-end.json`](docs/measurements/simulated-low-end.json)):

| Step | Result |
|---|---|
| First visit on slow 3G: first paint | 1.9 s |
| First visit on slow 3G: ready to answer, and offline-ready | 3.5 s |
| Page download on first visit | 54 KB, 16 requests (the service worker then caches the app shell) |
| Answer on the slow CPU, typed question to painted reply | about 125 ms median, about 200 ms worst |
| Built-in test, 200 searches on the slow CPU | 1.5 ms median, 2.8–3.5 ms p95 |
| JavaScript memory after 8 answers and the test | 4–6 MB |
| Scrolling under the header (3 s) | 60 fps, 0 frames over 50 ms |
| **Airplane mode, reopen** | ready in 0.4 s, answers in about 0.12 s |

Limits: Chrome slows the CPU but not the GPU; the design uses no blur, so the GPU has little to do, but a real phone is still checked with the [low-end checklist](docs/DEMO.md#low-end-phone-check).

## Live measurements (in the app)

**Réglages** (header) → **Mesures**, or the receipt link under any answer. Every value is measured in the browser that opens it, on that device; nothing is estimated, and what a browser does not expose is shown as "not available".

| Group | Measured | How |
|---|---|---|
| Speed | Ready after, search index build, median and 95th-percentile answer time | `performance.now()` around each step |
| Speed test | 200 searches on this device (median, p95, total), conversation untouched | the real search engine, in-process |
| Weight | App code size and **bytes received this load** (0 when served from the device), documents, storage used, JS memory | Resource Timing (Cache API fallback), `navigator.storage.estimate()`, `performance.memory` (Chrome) |
| Network | **Requests started while answering: counted, always 0**; documents received this session | Resource Timing entries between the start and end of each answer |
| Device | CPU cores, memory, connection type, data saver | `navigator.hardwareConcurrency`, `deviceMemory`, `connection` |

"Copier le rapport (JSON)" puts the full measurement on the clipboard, to compare phones or attach to a report. On a laptop (Chrome, second visit): ready after ~90 ms, index built in ~13 ms, 200 searches with a 0.2 ms median, 0 network requests while answering, 0 bytes of code received.

## Design: the Mémoire 2046 look

Dalil lives inside the museum, so it looks like the museum: its night palette (#07090d → #151b24), warm white text, amber for what matters (logo, send button, focus), blue for the future, pill buttons and the museum's easing.

- **Fonts from the host, never downloaded by Dalil**: `--font-inter`, `--font-cairo` and `--font-jb` (set by the museum page) are used when present, else the device's own fonts. The standalone app downloads no font.
- **A constellation on the home screen**: each question asked lights the next star and draws the line to it. One small inline SVG, mirrored in Arabic.
- **Fiction is visible**: imagined exhibits carry a blue « Souvenir du futur, imaginé (year) » badge, also read aloud and kept in shared SMS.
- **Frugal by construction**: no image, no blur over content, two radial glows and a gradient for the scenery.
- **Dark first** (`theme="dark"` forces it in the museum); a light mode remains for the standalone app in full sun.
- **Readable by construction**: every text color is checked at ≥ 4.5:1 over every surface it can sit on (lowest pair: 6.97:1). High contrast and large text follow the museum's own accessibility panel; reduced motion stops every animation.

## Eco-receipt: what each answer costs

Every searched answer carries a receipt: bytes sent over the internet (always 0), measured compute time, estimated energy, and how many times less that is than one cloud AI request. The receipt button in the header (and "Voir le bilan") opens **"Ce que Dalil a économisé"**: running totals kept on the device, energy saved, the equivalent share of a phone charge, and real storage used (`navigator.storage.estimate`).

All figures are estimates, shown with their sources in the app ("Comment c'est calculé"):

| Constant | Value | Source |
|---|---|---|
| Cloud AI request | 0.24 Wh | [Google (2025), median Gemini Apps text prompt](https://cloud.google.com/blog/products/infrastructure/measuring-the-environmental-impact-of-ai-inference) |
| Mobile data | 0.15 kWh/GB | [GSMA Intelligence, 2023 global average](https://www.gsma.com/get-involved/gsma-foundry/wp-content/uploads/2024/12/131224-True-North-Green-Network.pdf) |
| Phone processor while busy | 2 W | Assumption |
| Phone battery | 15 Wh | Assumption (4,000 mAh at 3.85 V) |

Formulas live in `src/domain/footprint.ts` and are unit-tested.

## Listen (read aloud)

Each answer has a **Listen / Écouter / استمع** button that reads it with the phone's own voice (Web Speech API): no download, no server. Device voices work offline; a network voice is used only online and only if the device has none. With no usable voice for the answer's language, the button is not shown. Long answers are read sentence by sentence (some engines stop after ~15 s), a new question stops the reading.

## Share by SMS (costs as few SMS as possible)

Each answer has a **Partager / Share / مشاركة** button. The sheet shows the message exactly as it will be sent, **what it costs in SMS**, and the channels: SMS (works without mobile data), WhatsApp (online only), copy, and the phone's own share sheet when there is one.

An SMS holds 160 characters, but only 70 as soon as one character is outside the GSM-7 alphabet: a single `ê` or `’` turns 1 SMS into 3. So the message is composed in `src/domain/share.ts` (unit-tested against 3GPP TS 23.038):

- typographic punctuation (`’ « » — …`, no-break spaces) always becomes plain ASCII;
- for French and English, accents GSM-7 lacks (`ê ç î ô`, while `é è à` stay) are simplified **only if that saves at least one SMS**, and the sheet says so ("3 SMS au lieu de 6");
- the answer is cut between sentences to fit in 3 SMS at most; title, source and signature are always kept.

## Accessibility

- **Réglages panel** (the only header button): text size normal / large / extra large (one scale token), contrast like the device / standard / high. Choices and language are remembered on the device.
- **High contrast**: follows the device setting (`prefers-contrast: more`) unless the user chooses; Windows forced-colors mode keeps borders and focus visible.
- **Screen readers**: one short spoken message per answer ("Réponse trouvée : …, correspondance forte"); questions are `h2`, answer titles `h3`; landmarks for header, conversation and question box; native `<dialog>` for panels (focus trap, Esc, focus return).
- **Keyboard**: logical Tab order; `/` jumps to the question box; after choosing a suggestion with the keyboard, focus returns to the question box (touch users do not get the keyboard popping up).
- **Touch**: every control is at least 40 px, main ones 44 px. Reduced motion is respected.

Verified with axe-core 4.14 (WCAG 2.0/2.1/2.2 A and AA + best practices) in Chrome: **0 violations** across light, dark, high contrast, dark high contrast and Arabic, on the start screen, answers, the Affichage panel and the savings ticket. All 18 text/background token pairs are **≥ 5.3:1** in every theme (AA requires 4.5:1).

## Architecture: hexagonal (ports & adapters)

```
src/
  domain/           Pure logic, no browser APIs (unit-tested in Node)
    types.ts          KnowledgeDoc, Chunk, KnowledgePack, Answer
    text.ts           FR/AR/EN normalization, stopwords, light stemming
    markdown-doc.ts   Parse + chunk documents; build the release (manifest + one file per doc)
    sync-plan.ts      Which documents to fetch / remove; assemble the searchable pack
    knowledge-base.ts Topics and document lookup
    answer-policy.ts  Confidence → answer | partial | unknown
    preferences.ts    Text size / contrast / language choices (validated)
    footprint.ts      Eco-receipt formulas and cited constants
    ports.ts          Interfaces: KnowledgeRemote, KnowledgeCache, Retriever, ConnectivityMonitor
  application/
    ask-question.ts   Use case: question → Retriever → AnswerPolicy
    sync-knowledge.ts Use case: download only new/changed documents, all-or-nothing save
    assistant-store.ts State + actions; the UI subscribes (Observer)
  infrastructure/   Adapters implementing the ports
    http-knowledge-remote.ts  Manifest (revalidated) + fingerprinted document files
    indexeddb-knowledge-cache.ts  Documents kept on the device (IndexedDB "dalil")
    minisearch-retriever.ts   Keyword search, fuzzy + prefix (Strategy)
    browser-connectivity.ts   online/offline events
    local-storage-stats.ts    Footprint totals kept between visits
    local-storage-preferences.ts  Display choices kept between visits
  ui/
    dalil-assistant.ts  <dalil-assistant> Web Component (render only)
    tokens.css          Design tokens: palette primitives + semantic roles (light/dark)
    assistant.css       Component styles (tokens only, RTL-safe logical properties)
    i18n.ts             fr / ar / en strings and number formatting
    receipt.ts          Eco-receipt strip and savings ticket
    display-panel.ts    Réglages panel (text size, contrast, savings and measurements)
  main.ts           Composition root: wires adapters → store → element
```

Dependency rule (enforced by ESLint): `domain` imports nothing outside itself; `application` never imports `infrastructure` or `ui`.

To add semantic search or a local model later, write another `Retriever` and change one line in `main.ts`.

### How an answer is chosen

1. The question is normalized (accents, Arabic diacritics and letter variants, stopwords, light stemming).
2. MiniSearch ranks passages (title and tags weigh more; same-language passages get a small boost).
3. **Confidence** = share of meaningful question words found in the best passage (exact = 1, fuzzy/prefix = 0.5).
4. `≥ 0.6` → answer; `≥ 0.34` → partial (shown with a warning); below → "no reliable answer" + closest topics.

## Content: museum exhibits and guides

Dalil is the offline guide of the national-subject museum, **Mémoire 2046** (*le musée des réussites de l'Humanité, 2006–2046*, see [docs/MUSEUM-PLAN.md](docs/MUSEUM-PLAN.md)). Documents live in `content/docs/` (sub-folders included); each belongs to a room of `content/rooms.json` and says what it is.

**The museum's exhibits are imported, not rewritten.** `npm run import:museum -- <memoire2046 folder>` reads the museum app's own data (`src/data`) and writes one card per exhibit and language into `content/docs/museum/` (48 exhibits × FR/AR/EN, id = the museum's slug + language, e.g. `great-green-wall-fr`) and `content/rooms.json` (its 8 halls + the « Coin pratique » for the guides). Real exhibits cite the source checked for Dalil when there is one (13), otherwise the museum's exhibit page (16; until the museum is deployed, its exhibit data on GitHub: set `MUSEUM_URL=https://…` when re-importing to link the pages); `scripts/import-museum.ts` also holds a few search tags in visitors' words. Never edit the generated files: change the museum, then re-import.

| `kind` | Rule (checked by `npm run knowledge`) | Shown as |
|---|---|---|
| `real` | `year` from 2006 to 2026 and a `url` to a verifiable source | the exhibit and its source |
| `imagined` | `year` from 2027 to 2046 | always labelled « Souvenir du futur, imaginé (year) »: on screen, in what is read aloud, and in a shared SMS even when shortened |
| `guide` | no year needed | practical advice (the 59 digital-life documents, room `coin-pratique`) |

```markdown
---
id: unique-id-fr          # a-z, 0-9, "-"
title: Title shown to users
lang: fr                  # fr | ar | en
source: Citation shown with every answer
url: https://...          # optional
tags: comma, separated    # optional, Arabic comma "،" also accepted
question: Example question # optional, shown as a suggestion on the start screen
room: coin-pratique       # a room id from content/rooms.json
kind: real                # real | imagined | guide
year: 2007                # 2006–2046; required for real and imagined
---
Intro paragraph.

## Section heading
Each `##` section becomes a searchable passage (long sections are split).
Write headings with the words people ask with ("Les règles d'un mot de passe solide",
not "Les bonnes règles"): sections are ranked on their own heading and text.
```

`npm run knowledge` validates every file and writes the release (also run by `dev` and `build`):

```
public/knowledge/manifest.json            id, title, lang, fingerprint and size of every document; the rooms
public/knowledge/docs/<id>.<hash>.json    one file per document, named by its fingerprint
```

## Answer quality: measured, not guessed

`npm run eval` asks the real engine every question of [`content/eval/questions.json`](content/eval/questions.json): 264 questions in French, Arabic and English, written the way people ask (direct, paraphrase, abbreviation, loanword, typo, another language than the documents) including 33 that Dalil must **refuse** (out of scope, some sharing words with the documents). Each one ends as *found*, *missed*, *wrong* (answered from an unrelated document), *refused* or *overreach* (showed a document for an out-of-scope question). Details go to [`docs/measurements/eval.json`](docs/measurements/eval.json); a test keeps the score from getting worse.

| Engine | Score | Found (in scope) | Wrong | Refused (out of scope) |
|---|---|---|---|---|
| Keywords only | 77 % (50/65) | 40/54 | 1 | 10/11 |
| + synonyms (`content/synonyms.json`) | 91 % (63/69) | 50/54 | 1 | 13/15 |
| + section ranking, headings in users' words | 93 % (64/69) | 51/54 | 1 | 13/15 |
| Phase 1 content (41 documents), 49 new questions | 86 % (102/118) | 89/98 | 5 | 13/20 |
| + equivalents weigh half the user's own words, tags in users' words | 94 % (111/118) | 98/98 | 0 | 13/20 |
| Phase 2 content (59 documents), 31 new questions | 93 % (138/149) | 124/124 | 0 | 14/25 |
| Museum: 68 exhibit cards, 57 new questions | 93 % (191/206) | 176/176 | 0 | 15/30 |
| Mémoire 2046's 48 exhibits (FR/AR/EN) replace my cards; questions for every exhibit | **94 % (247/264)** | **231/231** | **0** | 16/33 |

The questions were written before tuning, and synonyms that only helped the test (associations such as "prix" → "cadeau") were removed: they would mislead on "le prix du pain". Remaining misses are listed by `npm run eval`.

Honest limits: the phase 1 questions were written before the documents, but a few tags were then added in the words of questions that failed (*message suspect*, *mot de passe changé*), so 98/98 is optimistic for new questions. The 17 overreaches are real shared words (*"capitale du Japon"* in Arabic finds the plastic-eating bacterium discovered in Japan; *"réparer un climatiseur"* finds the repair commons): *"réparer l'écran de mon téléphone"* finds the lost-phone document, which mentions the screen lock; *"prix du pain"* finds the fake-sellers document ("prix bas"). Questions about fees and official numbers (*"combien coûte un transfert Bankily"*) get the general document, which says to ask the operator, never a number.

## Answers that show the right section, and what goes with it

The document is chosen on everything (title, tags, headings, text). **Inside it, sections are ranked on their own words only**: the title is shared by every section, so it used to decide which section was shown, and the flagship question *"Comment créer un mot de passe solide ?"* got "Un mot de passe par compte" instead of the rules. Then:

- other sections of the same document that match the question nearly as well are shown with it, under *"Aussi dans cette fiche"* (at most 2, in document order);
- an introduction gives context, not the steps: when it is the best match, the best real section follows it;
- sections that only share the title are left out, so a precise question gets a short answer (5 of 69 test questions get companions plus the intro rule; not the whole document);
- *Écouter* reads everything shown; *Partager* sends the main passage only, to keep the SMS count low.

Still quoted text with its source: nothing is generated.

## Synonyms

`content/synonyms.json` maps the words people use to the words the documents use, in the same format as the Hassaniya vocabulary below: abbreviations (*mdp*), loanwords (*باسورد*, *data*), synonyms (*escroquerie*, *كلمة المرور*), local services (*Bankily*, *Masrvi*, *Sedad* → mobile payment) and cross-language words (*password* → *mot de passe*, *كلمة السر*), so a question in English finds the French or Arabic document.

An equivalent is scored as an **alternative** to the user's word: "mdp" is fully covered by a passage about "mot de passe", and adding equivalents never lowers the confidence of an answer. Synonyms are applied silently; Hassaniya terms are shown.

## Hassaniya vocabulary

People often ask in Hassaniya; the documents are in standard Arabic and French. `content/dialects/hassaniya.json` maps Hassaniya words and phrases to the words the documents use:

```json
{
  "entries": [
    { "term": "<Hassaniya word or phrase>", "means": ["<standard Arabic>", "<French>"] }
  ]
}
```

- **Written by native speakers.** The file ships empty: no vocabulary is invented. 50–100 everyday question words cover most questions.
- **Matching** uses the same processing as the search (tashkeel, alef/ya/ta-marbuta variants, Arabic article, plurals, case, accents, common words ignored), whole words only, multi-word phrases in order, and a glued و/ف ("and"/"so") on the first word.
- **Transparency:** when a term is recognized, the reply says so above the answer, e.g. *Compris en hassaniya : «term» ≈ «meaning»*.
- **Updates** like a document: the vocabulary is part of the content version, so phones pick up an edited list on their next visit online, without downloading the documents again.
- `npm run knowledge` rejects a malformed file (missing `term`/`means`, duplicate term) with the entry number.

## Content updates (download only what changed)

1. On start, Dalil loads the documents stored on the device (IndexedDB), so it is ready instantly, even offline.
2. If online, it revalidates the small manifest and compares fingerprints: only new or changed documents are downloaded, deleted ones are removed.
3. Every downloaded file is checked against its fingerprint and saved in one transaction: a failed or partial update changes nothing.
4. The search index is rebuilt only if something changed; the conversation is kept. Sync runs again when the connection comes back.

The service worker caches only the app shell, so publishing new content never requires an app update.

IndexedDB database `dalil` (version 1):

| Store | Key | Value |
|---|---|---|
| `docs` | `id` | `{ id, hash, chunks }` |
| `meta` | `"state"` | `{ version, order, examples, syncedAt }` |

## Embedding in the national challenge app

`npm run build:embed` produces `dist-embed/`: one script (`dalil.js`, 121.3 KB / 38.5 KB gzip, or `dalil.mjs`) and the `knowledge/` folder. One tag is enough:

```html
<script src="/dalil/dalil.js" defer></script>
<dalil-assistant heading-level="2" style="height: 600px"></dalil-assistant>
```

`<dalil-assistant>` is a standard Web Component with Shadow DOM, so it works inside any framework. It follows the page's language, registers no service worker (no conflict with the host's), exposes `ask(question)` and emits `dalil:ready` / `dalil:answer` events, and can be restyled by overriding the `--dl-*` tokens. `npm run preview:embed` serves a demo host page at http://localhost:4174/demo.html.

Full guide for the host app: [docs/INTEGRATION.md](docs/INTEGRATION.md).

Dalil ships standalone: Mémoire 2046 does not embed it. The museum can link to it (for example `https://…/?room=cosmos` from a hall, `?exhibit=<slug>-<lang>` from an exhibit page or a QR code). The embed stays available for any host app that wants it later.

## Privacy

Questions never leave the device. Nothing is tracked or stored on a server.
