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
| 2 | ★ Activer la validation en deux étapes | new | |
| 3 | ★ Compte piraté : récupérer son compte (Facebook, e-mail) | new | |
| **Scams** ||||
| 4 | Arnaques par SMS ou appel | exists | |
| 5 | ★ Faux liens et faux sites (hameçonnage) | new | |
| 6 | ★ Fausses offres d'emploi | new | |
| 7 | ★ Faux vendeurs sur Facebook et WhatsApp | new | |
| 8 | ★ « Un proche en difficulté » qui demande de l'argent | new | |
| 9 | Faux gains, loteries et cadeaux | new | |
| **Mobile money (Bankily, Masrvi, Sedad…)** ||||
| 10 | ★ Utiliser le paiement mobile sans risque | new | |
| 11 | ★ Argent envoyé au mauvais numéro | new | Official procedure, if any (otherwise: "contact your service") |
| 12 | Faux agents et faux remboursements | new | |
| **WhatsApp** ||||
| 13 | ★ Compte WhatsApp volé (le code à 6 chiffres) | new | |
| 14 | ★ Fausses informations : vérifier avant de transférer | new | |
| 15 | Confidentialité WhatsApp : photo, statut, groupes | new | |
| **Phone basics** ||||
| 16 | ★ Téléphone perdu ou volé | new | Operator SIM-blocking procedure (or generic) |
| 17 | ★ Mémoire pleine : libérer de l'espace | new | |
| 18 | Mises à jour : pourquoi et comment | new | |
| 19 | Installer une application sans risque | new | |
| 20 | Économiser la batterie | new | |
| **Internet and data** ||||
| 21 | Économiser ses données mobiles | exists | |
| 22 | ★ Wi-Fi public : les précautions | new | |
| **Privacy** ||||
| 23 | Protéger ses données personnelles | exists | |
| 24 | Photos et localisation : ce qu'on partage sans le savoir | new | |
| **Family** ||||
| 25 | ★ Protéger un parent âgé des arnaques | new | |
| 26 | ★ Enfants et téléphone : règles simples | new | |
| 27 | Harcèlement en ligne : que faire | new | Real support contacts, if any |
| **Using Dalil** ||||
| 28 | Utiliser Dalil sans Internet | exists | |
| 29 | Écouter et partager une réponse | new | |

**Phase 1:** the 17 ★ topics plus the 5 existing ones = 22 topics, about 40 documents in French and Arabic.
**Phase 2:** the other 7 topics, once phase 1 is reviewed.

## With each phase

- Synonyms for the new topics (`content/synonyms.json`).
- 2–3 test questions per topic, written **before** the documents (`content/eval/questions.json`), including traps; `npm run eval` gives the new score.
- Example questions on the home screen chosen from the most useful topics.

## Review checklist (team, per document)

- [ ] Accurate for Mauritania (services, habits, words).
- [ ] No invented number, fee, website or legal claim.
- [ ] Arabic reads naturally; add Hassaniya words to `content/dialects/hassaniya.json`.
- [ ] A person who reads with difficulty understands it when it is read aloud.
