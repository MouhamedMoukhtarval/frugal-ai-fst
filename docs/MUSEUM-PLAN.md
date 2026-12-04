# Dalil in the national subject: the museum's offline guide

**National subject 2026:** *le musée des réussites de l'Humanité, 2006–2046*, open to everyone and accessible to as many people as possible.
**Split:** another team builds the museum app, **Mémoire 2046**. Dalil is its **standalone** offline guide: a separate app that answers visitors' questions about the museum's exhibits, without a connection once loaded. The museum links to it; it is not embedded (decided 2026-12-04). The `<dalil-assistant>` embed ([INTEGRATION.md](INTEGRATION.md)) stays available. "Dalil" (دليل) means *guide*.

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
4. ✅ **Mémoire 2046's content, standalone app** (done 2026-12-04):
   - Dalil answers from **the museum's own 48 exhibits** (`npm run import:museum -- <memoire2046>`, FR/AR/EN); my 68 proposal cards are retired (still in git history).
   - Dalil's look matches the museum (night palette, amber, blue for the future).
   - Links from the museum: `?room=<hall>` puts the visitor in a hall, `?exhibit=<slug>-<lang>` opens a card (also for QR codes next to the exhibits).
   - An embedded version (a « Guide » panel inside the museum) was built and tested, then removed from the museum at its team's request; it can be restored from the museum repo's commit `ce491e5`.
   - Still to do: deploy, and test on a low-end phone.

## Needed from the museum team

- A link to Dalil from the museum (menu, exhibit pages or QR codes), once Dalil is deployed.
- Sources for the 16 real exhibits that cite only the museum page (add a `credit`/source field in their data, or tell us the link).
- Re-run `npm run import:museum` whenever they change their exhibits.
