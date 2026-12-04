# Dalil content plan: digital life guide for Mauritania

**Audience.** People with weak or costly internet, cheap phones, reading in Arabic or French (asking in Hassaniya), some reading with difficulty.

**Scope.** Practical, everyday digital safety and phone use. Out of scope: health, law, religion, official procedures that need an authority (fees, phone numbers, deadlines).

## Rules for every document

1. **Practical:** answers "what do I do?" in short steps, as for a relative.
2. **Nothing official is invented.** No fees, phone numbers, websites, deadlines or legal claims unless the team supplies a verifiable source. Otherwise the document says *"contact the official service of your operator / bank"*.
3. **Headings use the words people ask with** (sections are ranked on their own words).
4. **French and Arabic** for every topic (English kept for the existing three).
5. **Sources:** written from widely published general guidance, marked *"Fiche pratique Dalil"*. Each document is reviewed by a team member before the demo (checklist at the end).
6. **Size:** 150–300 words per document, 2–4 sections. 30 topics × 2 languages ≈ 120 KB of documents, synced once.

## Topics (★ = phase 1, written first)

| # | Topic | Status | Needs from the team |
|---|---|---|---|
| **Accounts and passwords** ||||
| 1 | Créer un mot de passe solide | exists | |
| 2 | ★ Activer la validation en deux étapes | written, to review | |
| 3 | ★ Compte piraté : récupérer son compte (Facebook, e-mail) | written, to review | |
| **Scams** ||||
| 4 | Arnaques par SMS ou appel | exists | |
| 5 | ★ Faux liens et faux sites (hameçonnage) | written, to review | |
| 6 | ★ Fausses offres d'emploi | written, to review | |
| 7 | ★ Faux vendeurs sur Facebook et WhatsApp | written, to review | |
| 8 | ★ « Un proche en difficulté » qui demande de l'argent | written, to review | |
| 9 | Faux gains, loteries et cadeaux | written, to review | |
| **Mobile money (Bankily, Masrvi, Sedad…)** ||||
| 10 | ★ Utiliser le paiement mobile sans risque | written, to review | |
| 11 | ★ Argent envoyé au mauvais numéro | written, to review | Official procedure, if any (otherwise: "contact your service") |
| 12 | Faux agents et faux remboursements | written, to review | |
| **WhatsApp** ||||
| 13 | ★ Compte WhatsApp volé (le code à 6 chiffres) | written, to review | |
| 14 | ★ Fausses informations : vérifier avant de transférer | written, to review | |
| 15 | Confidentialité WhatsApp : photo, statut, groupes | written, to review | |
| **Phone basics** ||||
| 16 | ★ Téléphone perdu ou volé | written, to review | Operator SIM-blocking procedure (or generic) |
| 17 | ★ Mémoire pleine : libérer de l'espace | written, to review | |
| 18 | Mises à jour : pourquoi et comment | written, to review | |
| 19 | Installer une application sans risque | written, to review | |
| 20 | Économiser la batterie | written, to review | |
| **Internet and data** ||||
| 21 | Économiser ses données mobiles | exists | |
| 22 | ★ Wi-Fi public : les précautions | written, to review | |
| **Privacy** ||||
| 23 | Protéger ses données personnelles | exists | |
| 24 | Photos et localisation : ce qu'on partage sans le savoir | written, to review | |
| **Family** ||||
| 25 | ★ Protéger un parent âgé des arnaques | written, to review | |
| 26 | ★ Enfants et téléphone : règles simples | written, to review | |
| 27 | Harcèlement en ligne : que faire | written, to review | Real support contacts, if any |
| **Using Dalil** ||||
| 28 | Utiliser Dalil sans Internet | exists | |
| 29 | Écouter et partager une réponse | written, to review | |

**Phase 1 (written 2026-12-04, 30 documents, awaiting team review):** the 15 ★ topics plus the 5 existing ones = 20 topics, 41 documents in French and Arabic (English kept for the first three).
**Phase 2 (written 2026-12-04, 18 documents, awaiting team review):** the other 9 topics. Harassment gives no phone number: the team should add real support contacts if they exist.

## With each phase

- Synonyms for the new topics (`content/synonyms.json`).
- 2–3 test questions per topic, written **before** the documents (`content/eval/questions.json`), including traps; `npm run eval` gives the new score.
- Example questions on the home screen chosen from the most useful topics.

## Review checklist (team, per document)

- [ ] Accurate for Mauritania (services, habits, words).
- [ ] No invented number, fee, website or legal claim.
- [ ] Arabic reads naturally; add Hassaniya words to `content/dialects/hassaniya.json`.
- [ ] A person who reads with difficulty understands it when it is read aloud.
