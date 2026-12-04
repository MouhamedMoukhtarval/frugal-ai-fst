/**
 * Import the Mémoire 2046 museum (the national-subject app) as Dalil content.
 *
 *   npm run import:museum -- <path to the memoire2046 project>
 *   (or MUSEUM_DIR=<path> npm run import:museum)
 *
 * The museum's own data (src/data: rooms, exhibits, French / English /
 * Arabic texts) is the single source of truth. This script writes:
 *   content/docs/museum/<slug>-<lang>.md   one card per exhibit and language,
 *                                          id = the museum slug + language
 *   content/rooms.json                     the museum's rooms + Dalil's
 *                                          practical corner (the guides)
 * Exhibits dated after the museum's NOW are "imagined" (labelled as such by
 * Dalil). Real ones cite the external source checked for Dalil when there is
 * one (SOURCES below), otherwise the museum's exhibit page (MUSEUM_URL) or,
 * until the museum is deployed, its exhibit data on GitHub.
 *
 * Re-run it whenever the museum changes; never edit the generated files.
 */
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';
import { root } from './content.ts';

type Locale = 'fr' | 'en' | 'ar';
type Tri = Record<Locale, string>;
interface Hall { slug: string; num: string; name: Tri }
interface Exhibit { slug: string; year: number; hall: string; title: Tri; summary: Tri; text: Tri }

const LOCALES: Locale[] = ['fr', 'ar', 'en'];

/** Dalil's own room for the practical guides (not part of the museum's data). */
export const GUIDE_ROOM = {
  id: 'coin-pratique',
  title: { fr: 'Coin pratique : la vie numérique', ar: 'الركن العملي: الحياة الرقمية', en: 'Practical corner: digital life' },
};

/** Sources opened and date-checked on 2026-12-04 (docs/EXHIBITS-PROPOSAL.md), by museum slug. */
const SOURCES: Record<string, { url: string; label: Tri }> = {
  'paris-agreement': { url: 'https://unfccc.int/process-and-meetings/the-paris-agreement', label: { fr: 'CCNUCC', en: 'UNFCCC', ar: 'اتفاقية الأمم المتحدة الإطارية بشأن تغير المناخ' } },
  'great-green-wall': { url: 'https://www.unccd.int/our-work/ggwi', label: { fr: 'CNULCD', en: 'UNCCD', ar: 'اتفاقية الأمم المتحدة لمكافحة التصحر' } },
  'malaria-vaccine': { url: 'https://www.who.int/news/item/06-10-2021-who-recommends-groundbreaking-malaria-vaccine-for-children-at-risk', label: { fr: 'OMS, 6 octobre 2021', en: 'WHO, 6 October 2021', ar: 'منظمة الصحة العالمية، 6 أكتوبر 2021' } },
  'crispr-scissors': { url: 'https://www.nobelprize.org/prizes/chemistry/2020/press-release/', label: { fr: 'Prix Nobel de chimie 2020', en: 'Nobel Prize in Chemistry 2020', ar: 'جائزة نوبل للكيمياء 2020' } },
  'mrna-vaccines': { url: 'https://www.nobelprize.org/prizes/medicine/2023/press-release/', label: { fr: 'Prix Nobel de médecine 2023', en: 'Nobel Prize in Medicine 2023', ar: 'جائزة نوبل للطب 2023' } },
  'rwanda-blood-drones': { url: 'https://www.gavi.org/news/media-room/rwanda-launches-worlds-first-national-drone-delivery-service-powered-zipline', label: { fr: 'Gavi, octobre 2016', en: 'Gavi, October 2016', ar: 'تحالف غافي، أكتوبر 2016' } },
  'mpesa-mobile-money': { url: 'https://en.wikipedia.org/wiki/M-Pesa', label: { fr: 'Wikipédia : M-Pesa', en: 'Wikipedia: M-Pesa', ar: 'ويكيبيديا: إم بيسا' } },
  'higgs-boson': { url: 'https://home.cern/science/physics/higgs-boson', label: { fr: 'CERN', en: 'CERN', ar: 'المنظمة الأوروبية للأبحاث النووية (سيرن)' } },
  alphafold: { url: 'https://www.nobelprize.org/prizes/chemistry/2024/press-release/', label: { fr: 'Prix Nobel de chimie 2024', en: 'Nobel Prize in Chemistry 2024', ar: 'جائزة نوبل للكيمياء 2024' } },
  'gravitational-waves': { url: 'https://www.nobelprize.org/prizes/physics/2017/press-release/', label: { fr: 'Prix Nobel de physique 2017', en: 'Nobel Prize in Physics 2017', ar: 'جائزة نوبل للفيزياء 2017' } },
  'first-black-hole-image': { url: 'https://en.wikipedia.org/wiki/Event_Horizon_Telescope', label: { fr: 'Wikipédia : Event Horizon Telescope', en: 'Wikipedia: Event Horizon Telescope', ar: 'ويكيبيديا: تلسكوب أفق الحدث' } },
  'webb-first-light': { url: 'https://science.nasa.gov/mission/webb/', label: { fr: 'NASA : télescope James Webb', en: 'NASA: James Webb Space Telescope', ar: 'ناسا: تلسكوب جيمس ويب' } },
  'philae-comet': { url: 'https://en.wikipedia.org/wiki/Philae_(spacecraft)', label: { fr: 'Wikipédia : Philae', en: 'Wikipedia: Philae', ar: 'ويكيبيديا: فيلة' } },
};

/**
 * Extra search tags, by museum slug: the words visitors use that the museum's
 * text does not (found with `npm run eval`). Tags only help search; they are
 * never shown as facts.
 */
const SEARCH_TAGS: Record<string, Partial<Tri>> = {
  'mpesa-mobile-money': { fr: 'mobile money, histoire', en: 'mobile money, history', ar: 'المال عبر الهاتف' },
  'webb-first-light': { fr: 'télescope James Webb', en: 'James Webb telescope', ar: 'تلسكوب جيمس ويب' },
  'rwanda-blood-drones': { fr: 'drones, Rwanda', en: 'drones, Rwanda', ar: 'طائرات بدون طيار، رواندا' },
};

const MUSEUM_CARD: Tri = { fr: "Mémoire 2046, fiche de l'œuvre", en: 'Mémoire 2046, exhibit card', ar: 'ذاكرة 2046، بطاقة العمل' };

/** Where the museum's exhibit texts are published until its site URL is known (MUSEUM_URL). */
const MUSEUM_DATA_URL = 'https://github.com/Abderahman-MZ/memoire2046/tree/main/src/data';
const IMAGINED: Tri = { fr: 'Mémoire 2046, souvenir du futur', en: 'Mémoire 2046, memory from the future', ar: 'ذاكرة 2046، ذكرى من المستقبل' };

/** One line of front matter: no line breaks, Arabic comma kept. */
const line = (text: string) => text.replace(/\s+/g, ' ').trim();

async function loadMuseum(dir: string): Promise<{ halls: Hall[]; exhibits: Exhibit[]; now: number }> {
  const server = await createServer({
    root: dir,
    configFile: false,
    logLevel: 'silent',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false },
    resolve: { alias: { '@': join(dir, 'src') } },
  });
  try {
    const mod = (await server.ssrLoadModule('/src/data/museum.ts')) as { halls: Hall[]; exhibits: Exhibit[]; NOW: number };
    return { halls: mod.halls, exhibits: mod.exhibits, now: mod.NOW };
  } finally {
    await server.close();
  }
}

function card(e: Exhibit, hall: Hall, lang: Locale, now: number, siteUrl: string): string {
  const imagined = e.year > now;
  const known = SOURCES[e.slug];
  const source = imagined ? IMAGINED[lang] : known ? known.label[lang] : MUSEUM_CARD[lang];
  const url = imagined ? null : (known?.url ?? (siteUrl ? `${siteUrl}/exhibits/${e.slug}/` : MUSEUM_DATA_URL));
  const sep = lang === 'ar' ? '، ' : ', ';
  const head = [
    '# Generated from Mémoire 2046 (src/data) by `npm run import:museum`: edit the museum, not this file.',
    `id: ${e.slug}-${lang}`,
    `title: ${line(e.title[lang])}`,
    `lang: ${lang}`,
    `source: ${line(source)}`,
    ...(url ? [`url: ${url}`] : []),
    `room: ${e.hall}`,
    `kind: ${imagined ? 'imagined' : 'real'}`,
    `year: ${e.year}`,
    `tags: ${[line(hall.name[lang]), String(e.year), ...(SEARCH_TAGS[e.slug]?.[lang] ? [SEARCH_TAGS[e.slug][lang]] : [])].join(sep)}`,
  ];
  return `---\n${head.join('\n')}\n---\n${line(e.summary[lang])}\n\n${line(e.text[lang])}\n`;
}

async function main(): Promise<void> {
  const arg = process.argv[2] ?? process.env.MUSEUM_DIR;
  if (!arg) throw new Error('give the memoire2046 folder: npm run import:museum -- <path> (or MUSEUM_DIR=<path>)');
  const dir = resolve(arg);
  // Dalil is a separate site: link to the museum's exhibit pages when its public URL is given
  // (MUSEUM_URL=https://…), otherwise to the museum's published exhibit data.
  const siteUrl = (process.env.MUSEUM_URL ?? '').replace(/\/$/, '');
  const { halls, exhibits, now } = await loadMuseum(dir);
  const hallOf = new Map(halls.map((h) => [h.slug, h]));

  const out = join(root, 'content', 'docs', 'museum');
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  for (const e of exhibits) {
    const hall = hallOf.get(e.hall);
    if (!hall) throw new Error(`exhibit "${e.slug}": unknown room "${e.hall}"`);
    for (const lang of LOCALES) await writeFile(join(out, `${e.slug}-${lang}.md`), card(e, hall, lang, now, siteUrl));
  }

  const rooms = [
    ...halls.map((h, i) => ({ id: h.slug, title: { fr: h.name.fr, ar: h.name.ar, en: h.name.en }, order: i + 1 })),
    { ...GUIDE_ROOM, order: halls.length + 1 },
  ];
  await writeFile(join(root, 'content', 'rooms.json'), `${JSON.stringify({ rooms }, null, 2)}\n`);

  const imagined = exhibits.filter((e) => e.year > now).length;
  const sourced = exhibits.filter((e) => e.year <= now && SOURCES[e.slug]).length;
  console.log(
    `museum: ${exhibits.length} exhibits (${exhibits.length - imagined} real, ${imagined} imagined) in ${halls.length} rooms → ` +
      `${exhibits.length * LOCALES.length} cards; ${sourced} real exhibits cite a checked source, ` +
      `${exhibits.length - imagined - sourced} cite the museum page.`,
  );
}

main().catch((error: unknown) => {
  console.error(`museum import failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
