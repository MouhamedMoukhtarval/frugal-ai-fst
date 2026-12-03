/**
 * Text processing shared by indexing and querying, so both sides see the
 * same terms. Handles French accents, Arabic diacritics/letter variants and
 * very light stemming. No dictionaries, no models: a few hundred bytes.
 */

/** Same split rule as MiniSearch's default: whitespace and punctuation. */
const SPLIT = /[\n\r\p{Z}\p{P}]+/u;

const COMBINING_MARKS = /[̀-ͯ]/g;
// Arabic harakat, tanween, shadda, sukun, superscript alef, Quranic marks; hamza above/below.
const ARABIC_MARKS = /[ً-ٰٟۖ-ۭ]/g;
const TATWEEL = /ـ/g;
const ARABIC_INDIC_DIGITS = /[٠-٩]/g;

/** Lowercase, strip accents and Arabic marks, unify common letter variants. */
export function normalizeText(input: string): string {
  return input
    .normalize('NFKD') // splits é → e + ◌́ and أ → ا + hamza mark
    .replace(COMBINING_MARKS, '')
    .replace(ARABIC_MARKS, '')
    .replace(TATWEEL, '')
    .replace(ARABIC_INDIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase();
}

export function tokenize(input: string): string[] {
  return input.split(SPLIT).filter(Boolean);
}

// Stored in normalized form (no accents, unified Arabic letters).
const STOPWORDS = new Set(
  [
    // fr
    'le la les un une des de du et ou au aux en dans pour par sur avec sans ce cet cette ces',
    'est sont etre ai as avez ont je tu il elle nous vous ils elles on que qui quoi quel quelle',
    'quels quelles comment pourquoi quand mon ma mes ton ta tes son sa ses notre votre leur',
    'leurs mais ne pas plus se si y peut faire fait comme tout tous tres bien',
    // en
    'the an and or of to in on for with without is are was were be been how what why when',
    'where which who do does did can could should would my your our their it its this that',
    'these those me we they he she him her them about from as at by',
    // ar (normalized)
    'في من الي علي عن ان او ام هل ما ماذا كيف لماذا متي اين هذا هذه ذلك تلك التي الذي الذين',
    'مع كل هو هي انا نحن انت انتم هم لا لم لن قد كان كانت يمكن عند ثم بعد قبل',
  ]
    .join(' ')
    .split(' '),
);

const ARABIC_WORD = /^[؀-ۿ]+$/;
const LATIN_WORD = /^[a-z]+$/;
const ARABIC_PREFIXES = ['وال', 'بال', 'كال', 'فال', 'لل', 'ال'];

/** Very light stemming: Arabic article/conjunction prefixes and -ات, Latin plural s/x. */
export function stem(term: string): string {
  if (ARABIC_WORD.test(term)) {
    let t = term;
    for (const prefix of ARABIC_PREFIXES) {
      if (t.startsWith(prefix) && t.length - prefix.length >= 2) {
        t = t.slice(prefix.length);
        break;
      }
    }
    if (t.length > 4 && t.endsWith('ات')) t = t.slice(0, -2);
    return t;
  }
  if (LATIN_WORD.test(term) && term.length > 3 && /[sx]$/.test(term) && !term.endsWith('ss')) {
    return term.slice(0, -1);
  }
  return term;
}

/** Turn one raw token into an index/query term, or null to drop it. */
export function processTerm(raw: string): string | null {
  const term = normalizeText(raw);
  if (term.length < 2 || STOPWORDS.has(term)) return null;
  return stem(term);
}

/** Unique processed terms of a query, in order. */
export function queryTerms(query: string): string[] {
  const out: string[] = [];
  for (const token of tokenize(query)) {
    const term = processTerm(token);
    if (term && !out.includes(term)) out.push(term);
  }
  return out;
}
