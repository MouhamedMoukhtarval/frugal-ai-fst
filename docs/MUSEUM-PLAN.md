# Dalil in the national subject: the museum's offline guide

**National subject 2026:** *le musée des réussites de l'Humanité, 2006–2046*, open to everyone and accessible to as many people as possible.
**Split:** another team builds the museum app; Dalil is embedded in it as the guide that visitors ask questions to (`<dalil-assistant>`, see [INTEGRATION.md](INTEGRATION.md)). "Dalil" (دليل) means *guide*.

## What Dalil brings to the museum

- **Ask the guide, offline:** "qui a inventé…", "c'est quoi…", "quelle salle parle de…": the answer comes from the exhibit card, with its source, without network once the content is downloaded.
- **Accessible:** French, Arabic (RTL), English; questions in Hassaniya; answers read aloud; large text and high contrast; works on low-end phones.
- **Honest about fiction:** exhibits from 2006–2026 are real and cite a verifiable source; exhibits from 2027–2046 are the team's "souvenirs du futur" and are labelled as imagined. Dalil never presents an invented exhibit as a fact.

## Data model: one exhibit = one Markdown document

Same format as today, with three new front-matter fields:

| Field | Type | Rule |
|---|---|---|
| `room` | slug, required | The museum room (Mémoire 2046's halls: `living-planet`, `cosmos`…, plus `coin-pratique`). Must exist in `content/rooms.json`. |
| `year` | integer, required for exhibits | 2006–2046. |
| `kind` | `real` \| `imagined` \| `guide` | `real` needs a verifiable `source` (name + link); `imagined` is shown with the label « Souvenir du futur, imaginé »; `guide` = the practical documents. |

`content/rooms.json`: `{ "rooms": [{ "id", "title": {fr, ar, en}, "order" }] }`.

The 59 practical documents form Dalil's own room **« Coin pratique : la vie numérique »** (`coin-pratique`, `kind: guide`), next to the museum's 8 halls.

## Host ↔ Dalil API (additions)

| Addition | What it does |
|---|---|
| `room="sante"` attribute | Scopes questions to one room (the visitor is in that room); falls back to the whole museum if nothing matches. |
| `dalil.show('exhibit-id')` | Opens Dalil on an exhibit card (from a museum page or a QR code). |
| `dalil:answer` event (exists) | Now also carries `exhibit: { id, room, kind, year }` and `otherRoom`, so the museum can highlight the exhibit or show the way. |

## Steps

1. ✅ **Content model** (done 2026-12-04): `room`, `year`, `kind` in the parser and the pack; `rooms.json`; the "imagined" label on answers; tests. The existing documents get `room: telephone-afrique`, `kind: guide`.
2. ✅ **Exhibits** (cards written 2026-12-04 for the proposed list, [EXHIBITS-PROPOSAL.md](EXHIBITS-PROPOSAL.md); the museum team can still cut or add): agree on the list of rooms and exhibits with the museum team; write the real ones (2006–2026) with checked sources, and the imagined ones (2027–2046) as the team decides; eval questions first, as before.
3. ✅ **Host API** (done 2026-12-04): `room` attribute, `show()`, the richer event; update INTEGRATION.md and the demo page.
4. ✅ **Integration with Mémoire 2046** (done 2026-12-04, branch `dalil-guide` of the museum repo, not pushed):
   - Dalil answers from **the museum's own 48 exhibits** (`npm run import:museum`, FR/AR/EN); my 68 proposal cards are retired (still in git history).
   - `src/components/DalilGuide.tsx`: a « Guide » button on every page (not the 3D tour) opens a side panel (full screen on phones); the script loads on first open; the room follows the page; « Demander au guide » on each exhibit page opens its card; language, high contrast and large text are passed on; loading and error states.
   - Dalil's look matches the museum (night palette, amber, Inter / Cairo / JetBrains Mono taken from the page).
   - `npm run export:museum` copies the build into the museum's `public/dalil/`.
   - Still to do: the museum has **no service worker**, so its pages are not offline (Dalil's answers are, once loaded); a joint test on a low-end phone.

## Needed from the museum team

- Review and merge the `dalil-guide` branch.
- Sources for the 16 real exhibits that cite only the museum page (add a `credit`/source field in their data, or tell us the link).
- Whether to add a service worker to the museum (precache `/dalil/dalil.js`, not `/dalil/knowledge/`).
