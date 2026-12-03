# Dalil — دليل

A frugal, offline-first assistant for the **Frugal AI Challenge 2026** (Nuit de l'Info, FST — Université de Nouakchott).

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

## Demo scenario (online, then offline)

1. `npm run build && npm run preview`, open http://localhost:4173.
2. Wait for the indicator **"Connecté. Fonctionne aussi hors ligne."**
3. Ask *"Comment créer un mot de passe solide ?"* → answer with source and time.
4. Turn the network off (DevTools → Network → Offline, or airplane mode) and reload.
5. Indicator shows **"Hors ligne. Les réponses viennent de cet appareil."** Ask again: same answers.
6. Ask *"Quelle est la capitale du Japon ?"* → honest "no reliable answer" plus topic suggestions.
7. Switch to **العربية**: right-to-left layout; ask *"كيف أتعرف على رسائل الاحتيال؟"*.

## Measured footprint (current build)

| Item | Size / time |
|---|---|
| App JavaScript | 53.2 KB (17.8 KB gzip) |
| Everything cached for offline (app + pack) | 77.6 KB |
| Knowledge pack (11 docs, 38 passages) | 18.8 KB |
| Icons and images | inline SVG + CSS motif, no image files |
| Fonts downloaded | 0 (device fonts) |
| Answer time | ~1–4 ms on a laptop |

## Design: refined Mauritanian identity

- Night indigo (dyed melhfa cloth) with the flag's green, gold and red; a tent-textile triangle band under the header, drawn in pure CSS.
- AI interaction patterns from [The Shape of AI](https://www.shapeof.ai/) and Vercel AI Elements: example questions (wayfinders), an identified assistant with a match-strength badge, a citation chip and a "quoted, not generated" trust line on every answer.
- Light and dark mode follow the device setting; Arabic switches the layout to right-to-left.

## Architecture: hexagonal (ports & adapters)

```
src/
  domain/           Pure logic, no browser APIs (unit-tested in Node)
    types.ts          KnowledgeDoc, Chunk, KnowledgePack, Answer
    text.ts           FR/AR/EN normalization, stopwords, light stemming
    markdown-doc.ts   Parse + chunk documents into a pack (used by the build script)
    knowledge-base.ts Topics and document lookup
    answer-policy.ts  Confidence → answer | partial | unknown
    ports.ts          Interfaces: KnowledgeSource, Retriever, ConnectivityMonitor
  application/
    ask-question.ts   Use case: question → Retriever → AnswerPolicy
    assistant-store.ts State + actions; the UI subscribes (Observer)
  infrastructure/   Adapters implementing the ports
    http-knowledge-source.ts  Loads the pack (served from the SW cache offline)
    minisearch-retriever.ts   Keyword search, fuzzy + prefix (Strategy)
    browser-connectivity.ts   online/offline events
  ui/
    dalil-assistant.ts  <dalil-assistant> Web Component (render only)
    tokens.css          Design tokens: palette primitives + semantic roles (light/dark)
    assistant.css       Component styles (tokens only, RTL-safe logical properties)
    i18n.ts             fr / ar / en strings
  main.ts           Composition root: wires adapters → store → element
```

Dependency rule (enforced by ESLint): `domain` imports nothing outside itself; `application` never imports `infrastructure` or `ui`.

To add semantic search or a local model later, write another `Retriever` and change one line in `main.ts`.

### How an answer is chosen

1. The question is normalized (accents, Arabic diacritics and letter variants, stopwords, light stemming).
2. MiniSearch ranks passages (title and tags weigh more; same-language passages get a small boost).
3. **Confidence** = share of meaningful question words found in the best passage (exact = 1, fuzzy/prefix = 0.5).
4. `≥ 0.6` → answer; `≥ 0.34` → partial (shown with a warning); below → "no reliable answer" + closest topics.

## Content: replacing the demo documents

Demo documents live in `content/docs/*.md` and are **sample content** (digital safety tips), to be replaced by documents for the national subject.

```markdown
---
id: unique-id-fr          # a-z, 0-9, "-"
title: Title shown to users
lang: fr                  # fr | ar | en
source: Citation shown with every answer
url: https://...          # optional
tags: comma, separated    # optional, Arabic comma "،" also accepted
question: Example question # optional, shown as a suggestion on the start screen
---
Intro paragraph.

## Section heading
Each `##` section becomes a searchable passage (long sections are split).
```

`npm run knowledge` validates every file and writes `public/knowledge/pack.json` (also run by `dev` and `build`).

## Embedding in the national challenge app

`<dalil-assistant>` is a standard Web Component with Shadow DOM, so it works inside any framework. The host page can restyle it by overriding the `--dl-*` tokens on the element and can point it at another pack with `pack-url="..."`.

## Privacy

Questions never leave the device. Nothing is tracked or stored on a server.
