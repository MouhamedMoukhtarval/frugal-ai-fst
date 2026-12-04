# Proposed rooms and exhibits for the museum (draft for the museum team)

A starting list to react to, not a decision. Every **real** exhibit below has a source link that was opened and whose date was checked on 2026-12-04. **Imagined** exhibits are ideas for the "souvenirs du futur" and are always shown labelled as imagined.

**Superseded (2026-12-04):** the museum team built Mémoire 2046 with its own 48 exhibits; Dalil now answers from those (`npm run import:museum`) and these 68 cards are retired (in git history). Kept as a record.

**Former status:** a card in French and Arabic is written for every exhibit below (68 files `content/docs/<id>-fr.md` / `-ar.md`, ids are the exhibit slugs, e.g. `bankily-fr`), with test questions written first. Cutting an exhibit = deleting its two files; adding one = two new files with `room`, `kind`, `year` (and `url` for a real one). Every card still needs the team review below.

**Review checklist per card:** the facts match the linked source; the Arabic reads naturally; nothing is stated as fact that the source does not say; imagined cards stay hopeful and name no real company or person as their author.

## Rooms

| id | Français | العربية | English |
|---|---|---|---|
| `sante` | Santé : vaincre les maladies | الصحة: الانتصار على الأمراض | Health: beating diseases |
| `climat` | Climat et énergie : réparer la planète | المناخ والطاقة: إصلاح الكوكب | Climate and energy: repairing the planet |
| `espace` | Espace et grandes découvertes | الفضاء والاكتشافات الكبرى | Space and great discoveries |
| `telephone-afrique` | Le téléphone qui a changé l'Afrique *(exists)* | الهاتف الذي غير أفريقيا | The phone that changed Africa |
| `ia-savoir` | Intelligence artificielle et savoir pour tous | الذكاء الاصطناعي والمعرفة للجميع | AI and knowledge for everyone |

## Real exhibits, 2006–2026 (29)

### Santé : vaincre les maladies

| Year | Exhibit | Why it belongs in the museum | Source |
|---|---|---|---|
| 2006 | Le vaccin contre le papillomavirus (HPV) | First vaccine that prevents a cancer (cervical cancer) | [Wikipedia: HPV vaccine](https://en.wikipedia.org/wiki/HPV_vaccine) |
| 2012 | CRISPR-Cas9, les ciseaux génétiques | Edit DNA precisely; Nobel Prize in Chemistry 2020 | [Nobel Prize 2020, press release](https://www.nobelprize.org/prizes/chemistry/2020/press-release/) |
| 2016 | Des drones qui livrent du sang au Rwanda | World's first national drone delivery service (Zipline), orders sent by text message | [Gavi, Oct 2016](https://www.gavi.org/news/media-room/rwanda-launches-worlds-first-national-drone-delivery-service-powered-zipline) |
| 2019 | Le vaccin contre Ebola | First approved Ebola vaccine (EU, November 2019), after the West African epidemic | [Wikipedia: Ebola vaccine](https://en.wikipedia.org/wiki/Ebola_vaccine) |
| 2020 | Les vaccins à ARN messager | COVID-19 vaccines built in under a year; Nobel Prize in Medicine 2023 | [Nobel Prize 2023, press release](https://www.nobelprize.org/prizes/medicine/2023/press-release/) |
| 2023 | Les vaccins contre le paludisme | WHO recommends R21/Matrix-M (2 Oct 2023), the second malaria vaccine after RTS,S (2021) | [WHO, 2 Oct 2023](https://www.who.int/news/item/02-10-2023-who-recommends-r21-matrix-m-vaccine-for-malaria-prevention-in-updated-advice-on-immunization) |
| 2025 | Une injection deux fois par an contre le VIH | Lenacapavir approved for HIV prevention (18 June 2025) | [STAT, 18 June 2025](https://www.statnews.com/pharmalot/2025/06/18/fda-approves-gilead-hiv-prevention-drug-lenacapavir-yeztugo-next-best-thing-to-vaccine/) |

### Climat et énergie : réparer la planète

| Year | Exhibit | Why | Source |
|---|---|---|---|
| 2007 | La Grande Muraille verte | African-led restoration of the Sahel across 22 countries, **Mauritania included**; adopted by the African Union in 2007 | [UNCCD](https://www.unccd.int/our-work/ggwi) |
| 2015 | L'Accord de Paris | Nearly every country commits to limit warming | [UNFCCC](https://unfccc.int/process-and-meetings/the-paris-agreement) |
| 2016 | Noor Ouarzazate, le soleil du désert | One of the world's largest solar plants, in Morocco (completed 2016) | [Wikipedia](https://en.wikipedia.org/wiki/Ouarzazate_Solar_Power_Station) |
| 2016 | L'amendement de Kigali | Countries agree to phase down HFCs, gases that warm the planet | [Wikipedia](https://en.wikipedia.org/wiki/Kigali_Amendment) |

### Espace et grandes découvertes

| Year | Exhibit | Why | Source |
|---|---|---|---|
| 2012 | Le boson de Higgs | The particle that explains mass, found at CERN | [CERN](https://home.cern/science/physics/higgs-boson) |
| 2014 | Philae se pose sur une comète | First landing on a comet (12 Nov 2014) | [Wikipedia](https://en.wikipedia.org/wiki/Philae_(spacecraft)) |
| 2015 | Les ondes gravitationnelles | Einstein's prediction heard for the first time; Nobel Prize in Physics 2017 | [Nobel Prize 2017, press release](https://www.nobelprize.org/prizes/physics/2017/press-release/) |
| 2015 | La fusée qui revient se poser | First orbital rocket stage to land upright (22 Dec 2015 UTC), cheaper access to space | [Wikipedia](https://en.wikipedia.org/wiki/Falcon_9_flight_20) |
| 2019 | La première photo d'un trou noir | Event Horizon Telescope, a planet-sized telescope network | [Wikipedia](https://en.wikipedia.org/wiki/Event_Horizon_Telescope) |
| 2021 | Un hélicoptère vole sur Mars | Ingenuity, first powered flight on another planet | [NASA](https://science.nasa.gov/mission/mars-2020-perseverance/ingenuity-mars-helicopter/) |
| 2021 | Le télescope James Webb | Sees the first galaxies of the universe | [NASA](https://science.nasa.gov/mission/webb/) |

### Le téléphone qui a changé l'Afrique

The 59 practical guides already here become this room's « Coin pratique ».

| Year | Exhibit | Why | Source |
|---|---|---|---|
| 2007 | M-Pesa, l'argent dans le téléphone | Mobile money starts in Kenya; banking without a bank | [Wikipedia](https://en.wikipedia.org/wiki/M-Pesa) |
| 2007 | Kiwix, Wikipédia sans Internet | Offline encyclopedia for schools without connection; the same idea as Dalil | [Wikipedia](https://en.wikipedia.org/wiki/Kiwix) |
| 2008 | Le premier téléphone Android | Opens the way to affordable smartphones | [Wikipedia](https://en.wikipedia.org/wiki/HTC_Dream) |
| 2009 | WhatsApp | Free messages and voice notes, the way Mauritania talks | [Wikipedia](https://en.wikipedia.org/wiki/WhatsApp) |
| 2020 | Bankily, la banque dans la poche en Mauritanie | Mobile bank of BPM (January 2020), also on basic phones by USSD | [Comviva case study](https://www.comviva.com/resources/success-stories/inclusive-banking-to-transform-mauritania-towards-a-digital-economy/) |

### Intelligence artificielle et savoir pour tous

| Year | Exhibit | Why | Source |
|---|---|---|---|
| 2012 | Le Raspberry Pi | A full computer for the price of a book, made for schools | [Wikipedia](https://en.wikipedia.org/wiki/Raspberry_Pi) |
| 2012 | AlexNet, les machines apprennent à voir | The start of modern deep learning | [Wikipedia](https://en.wikipedia.org/wiki/AlexNet) |
| 2016 | AlphaGo bat le champion de go | A machine wins at the hardest board game | [Wikipedia](https://en.wikipedia.org/wiki/AlphaGo_versus_Lee_Sedol) |
| 2019 | Masakhane, l'IA dans les langues africaines | A grassroots community building language technology "by Africans, for Africans" | [Masakhane](https://www.masakhane.io/), [paper](https://arxiv.org/abs/2003.11529) |
| 2020 | AlphaFold prédit la forme des protéines | A 50-year biology problem solved; Nobel Prize in Chemistry 2024 | [Nobel Prize 2024, press release](https://www.nobelprize.org/prizes/chemistry/2024/press-release/) |
| 2022 | ChatGPT | Conversational AI reaches the general public | [Wikipedia](https://en.wikipedia.org/wiki/ChatGPT) |

## Imagined exhibits, 2027–2046 (ideas, the team decides)

Always shown with « Souvenir du futur, imaginé (year) ». They should be hopeful, plausible, and never name a real company or person as having done something.

| Year | Room | Idea |
|---|---|---|
| 2031 | `telephone-afrique` | Le téléphone qui parle hassaniya : un assistant vocal qui comprend le hassaniya, sans Internet |
| 2034 | `sante` | La carte de santé dans la poche : le carnet de vaccination de chaque enfant, lisible partout, même hors ligne |
| 2038 | `climat` | La Grande Muraille verte rejoint les deux mers : la bande verte relie l'Atlantique à la mer Rouge |
| 2041 | `espace` | Un satellite construit par des étudiants du Sahel suit l'avancée du désert |
| 2044 | `ia-savoir` | L'IA frugale : une IA qui tient sur une carte mémoire et consomme moins qu'une ampoule |

## Balance

29 real exhibits: 7 health, 4 climate, 7 space, 5 phone, 6 AI. 8 are about Africa (drones in Rwanda, Ebola, malaria, Great Green Wall, Noor, M-Pesa, Bankily, Masakhane), 2 about Mauritania directly (Great Green Wall, Bankily). The climate room is the thinnest: add exhibits there first if the team has ideas.

## Questions for the museum team

1. Do these five rooms match your museum, or do you have your own rooms?
2. Which exhibits do you keep? Who writes the imagined ones?
3. Do your exhibit pages have ids we can share (for `dalil.show(id)` and QR codes)?
