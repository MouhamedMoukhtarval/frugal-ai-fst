# Dalil — demo script for the jury

Five minutes, one phone, airplane mode. Each step shows one judging criterion; the numbers come from the app itself, so the jury can check them on their own phone.

## Before the demo (the day before)

1. Open the deployed URL on the demo phone **with a connection**, once. Wait for **"Connecté. Fonctionne aussi hors ligne."**
2. Optional: browser menu → *Add to home screen*. Dalil then opens like an app, full screen.
3. Rehearse in **airplane mode**: close the tab, reopen it, ask a question. It must answer.
4. Check the voice: on the phone, *Settings → Text-to-speech* has a French (and if possible Arabic) voice installed. Without one, the Listen button stays hidden, which is expected.
5. Keep a second tab ready on the integration demo (`npm run preview:embed` → `/demo.html`) if a laptop is available.
6. Do the low-end phone test below and keep the copied JSON report.

## The script (5 minutes)

| Time | Do | Say | Criterion |
|---|---|---|---|
| 0:00 | Show the home screen | "Dalil answers questions about digital life from documents stored on the phone. No internet, no server, no AI model to download. It cites its source and says when it does not know." | Social impact |
| 0:30 | **Turn on airplane mode.** Tap the example *"Comment créer un mot de passe solide ?"* | "Airplane mode. The answer comes from the phone: quoted text, its source, and under it the cost: 0 byte of network, a few microwatt-hours." | Offline 20 pts, functionality |
| 1:10 | Ask *"Quelle est la capitale du Japon ?"* | "Not in its documents: it says so and suggests close topics instead of inventing. A generative model would make something up." | Reliability, verifiable sources |
| 1:40 | Switch to **العربية**, ask *"كيف أتعرف على رسائل الاحتيال؟"* | "Arabic, right to left, same engine." | Multilingual bonus |
| 2:00 | Tap **Écouter** on an answer | "Read aloud by the phone's own voice: nothing downloaded, works offline. For people who read with difficulty." | Voice bonus, inclusion |
| 2:20 | Tap **Partager** | "Sharing by SMS, which works without a data plan. Dalil counts the cost: one accent can triple the number of SMS, so it simplifies them only when that saves an SMS: here 3 SMS instead of 6." | Innovation, low-end phones |
| 3:00 | Receipt button → **Mesures** → **Lancer le test** | "Everything here is measured now, on this phone *(read the numbers out: ready after …, 200 searches, median …)*, and this line: **0 network requests while answering**, counted, not claimed. The whole app is 39 KB compressed." | Frugality 20 pts, measurements bonus |
| 3:40 | **Affichage** → text *Très grande*, contrast *Élevé* | "Text size and high contrast, kept between visits. Every color pair is checked at 4.5:1 or more, and the automated accessibility audit reports 0 violations." | Accessibility 15 pts |
| 4:10 | Go back to the home screen: the constellation | "*Dalil* means guide; desert travellers follow the stars. Every question you ask lights a star, and your sky fills up as you use it. Drawn in CSS and SVG: no image, no blur, nothing heavy for the phone." | Creativity |
| 4:30 | Laptop: integration demo page | "For the national app: one script, one tag. The host page asks Dalil questions and receives events." | Integration 25 pts |
| 4:50 | Close | "Offline, sourced, honest, measured, and 39 KB." | |

If something fails live, go straight to **Mesures**: it works offline and shows the numbers on its own.

## Likely questions

**"Where is the AI?"** Dalil is a retrieval system: multilingual normalization (French, Arabic, English), stemming, fuzzy matching and BM25-style ranking, plus a confidence threshold that decides between *answer*, *partial* and *I don't know*. No generative model, by design: no hallucination, no gigabyte download, answers in under a millisecond on any phone. A small semantic model (multilingual-e5-small) can be added later as an opt-in if the content needs it. Its quality is measured, not claimed: `npm run eval` asks 69 realistic questions (paraphrases, abbreviations, loanwords, other languages, out-of-scope traps) and scores **93 %**, with 1 wrong answer.

**"How is the content updated?"** Markdown files in `content/docs/`. On the next visit online, Dalil downloads only the documents that changed (a fingerprinted manifest), and keeps answering from the old ones if the update fails.

**"Where do the energy numbers come from?"** Google's August 2025 measurement for a median Gemini prompt (0.24 Wh) and GSMA's 2023 figure for mobile data (0.15 kWh per GB); the phone's own processing is estimated from the measured answer time. The sources are listed in the savings ticket ("Comment c'est calculé").

**"Hassaniya?"** The engine reads a Hassaniya → Arabic/French vocabulary (`content/dialects/hassaniya.json`): a question asked in Hassaniya is understood, and the reply shows what was understood (*«term» ≈ «meaning»*), so nobody is misled. The word list is written by native speakers rather than invented; it reaches phones like a document update.

**"Does it work on a cheap phone?"** Yes: run the test on yours (Mesures → Lancer le test). Simulated cheap phone (CPU 6× slower, slow 3G): ready in 3.5 s on the first visit, 0.4 s when reopened offline, answers in about 0.12 s, 4–6 MB of memory. See the low-end check below.

## Low-end phone check

On the slowest phone available (Android Go or 1–2 GB of RAM, Chrome):

1. Open the URL online, wait for "Fonctionne aussi hors ligne".
2. Airplane mode, close the tab, reopen it: the app must load and answer.
3. **Mesures → Lancer le test**, then **Copier le rapport (JSON)**; paste the report into `docs/measurements/<phone-model>.json`.
4. Note: time to first answer, whether scrolling stays smooth under the header, and whether the Listen button appears (it depends on installed voices).

Record the result here:

| Phone | Android / Chrome | Ready after | Test median | Test p95 | Requests while answering | Smooth? |
|---|---|---|---|---|---|---|
| Simulated: Chrome 157, CPU 6× slower, slow 3G, 360×640 (`scripts/measure-low-end.mjs`) | n/a | 3.5 s (first visit), 0.4 s (offline reopen) | 1.5 ms | 2.8–3.5 ms | 0 | 60 fps |
| *(real phone, to fill)* | | | | | 0 | |

## Deploying (GitHub Pages)

1. Create a GitHub repository (public, or private on a plan with Pages) and push `main`.
2. Repository **Settings → Pages → Source: GitHub Actions**.
3. Every push to `main` runs lint, tests and the build, then publishes to `https://<user>.github.io/<repository>/`. The workflow sets the sub-path automatically; the offline mode was tested under a sub-path.
