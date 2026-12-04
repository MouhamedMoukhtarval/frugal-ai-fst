/**
 * Share an answer by SMS (pure rules).
 *
 * An SMS carries 160 characters, but only 70 as soon as one character is
 * outside the GSM-7 alphabet (3GPP TS 23.038): a single "ê" or "’" can turn
 * 1 SMS into 3. So the message is composed to cost as few SMS as possible:
 * typographic punctuation always becomes plain ASCII, and for French/English
 * accents outside GSM-7 are simplified only when that saves at least one SMS.
 */
import { imaginedLabel } from './museum.ts';
import type { Chunk, Lang } from './types.ts';

const GSM_BASIC = new Set(
  '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡' +
    'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà',
);
/** Characters sent with an escape: they cost 2 units each. */
const GSM_EXTENDED = new Set('^{}\\[~]|€\f');

export const SMS_LIMITS = {
  gsm7: { single: 160, part: 153 },
  ucs2: { single: 70, part: 67 },
} as const;

/** Most SMS plans and phones handle up to 3 parts as one message comfortably. */
export const MAX_SMS = 3;

export interface SmsInfo {
  encoding: 'gsm7' | 'ucs2';
  /** Characters as the network counts them (escaped GSM characters count 2). */
  units: number;
  segments: number;
}

export function smsInfo(text: string): SmsInfo {
  let gsmUnits = 0;
  let gsm = true;
  for (const char of text) {
    if (GSM_BASIC.has(char)) gsmUnits += 1;
    else if (GSM_EXTENDED.has(char)) gsmUnits += 2;
    else {
      gsm = false;
      break;
    }
  }
  const encoding = gsm ? 'gsm7' : 'ucs2';
  // UCS-2 counts UTF-16 code units: an emoji costs 2.
  const units = gsm ? gsmUnits : text.length;
  const { single, part } = SMS_LIMITS[encoding];
  const segments = units === 0 ? 0 : units <= single ? 1 : Math.ceil(units / part);
  return { encoding, units, segments };
}

/** A global character class built from code points (keeps invisible characters out of the source). */
const anyOf = (...codes: number[]): RegExp => new RegExp(`[${String.fromCodePoint(...codes)}]`, 'g');

const APOSTROPHES = anyOf(0x2018, 0x2019, 0x02bc, 0x2032);
const QUOTES = anyOf(0x201c, 0x201d, 0x00ab, 0x00bb, 0x2033);
const DASHES = anyOf(0x2010, 0x2011, 0x2012, 0x2013, 0x2014, 0x2015);
const ELLIPSIS = anyOf(0x2026);
const SPACES = anyOf(0x00a0, 0x202f, 0x2007, 0x2009);
const BULLETS = anyOf(0x2022, 0x00b7);

/** Same meaning, GSM-7 punctuation: quotes, dashes, ellipsis, special spaces, bullets. */
export function plainPunctuation(text: string): string {
  return text
    .replace(APOSTROPHES, "'")
    .replace(QUOTES, '"')
    .replace(DASHES, '-')
    .replace(ELLIPSIS, '...')
    .replace(SPACES, ' ')
    .replace(BULLETS, '-')
    .replace(/ +/g, ' ');
}

const FOLD: Record<string, string> = { œ: 'oe', Œ: 'OE' };

/** ê → e, ç → c, ... only for characters GSM-7 lacks (é, è, à stay). */
export function foldAccents(text: string): string {
  let out = '';
  for (const char of text) {
    if (GSM_BASIC.has(char) || GSM_EXTENDED.has(char)) out += char;
    else if (FOLD[char]) out += FOLD[char];
    else {
      const base = char.normalize('NFD').replace(/\p{M}/gu, '');
      out += base.length === 1 && GSM_BASIC.has(base) ? base : char;
    }
  }
  return out;
}

export interface CheapestText {
  text: string;
  sms: SmsInfo;
  /** SMS count before accents were simplified; null when they were kept. */
  simplifiedFrom: number | null;
}

/** The cheapest faithful version of a text. Arabic is always UCS-2: nothing to fold. */
export function cheapest(text: string, lang: Lang): CheapestText {
  const plain = plainPunctuation(text);
  const sms = smsInfo(plain);
  if (lang === 'ar' || sms.encoding === 'gsm7') return { text: plain, sms, simplifiedFrom: null };
  const folded = foldAccents(plain);
  const foldedSms = smsInfo(folded);
  return foldedSms.segments < sms.segments
    ? { text: folded, sms: foldedSms, simplifiedFrom: sms.segments }
    : { text: plain, sms, simplifiedFrom: null };
}

const LABELS: Record<Lang, { source: string; signature: string }> = {
  fr: { source: 'Source', signature: 'Via Dalil, assistant hors ligne' },
  en: { source: 'Source', signature: 'Via Dalil, the offline assistant' },
  ar: { source: 'المصدر', signature: 'عبر دليل، مساعد دون إنترنت' },
};

export interface ShareDraft extends CheapestText {
  lang: Lang;
  /** False when the answer was shortened to fit MAX_SMS. */
  complete: boolean;
}

/** Body as reading units: each list item on its own line, paragraphs cut into sentences. */
function units(text: string): { text: string; line: boolean }[] {
  const out: { text: string; line: boolean }[] = [];
  for (const block of text.split(/\n\n+/)) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length && lines.every((l) => l.startsWith('- '))) {
      for (const l of lines) out.push({ text: l, line: true });
      continue;
    }
    const sentences = lines.join(' ').match(/[^.!?؟]+[.!?؟]*/g) ?? [];
    sentences.forEach((s, i) => out.push({ text: s.trim(), line: i === 0 }));
  }
  return out.filter((u) => u.text);
}

function assemble(head: string, body: { text: string; line: boolean }[], foot: string): string {
  const text = body.reduce((acc, u, i) => (i === 0 ? u.text : `${acc}${u.line ? '\n' : ' '}${u.text}`), '');
  return [head, text, foot].filter(Boolean).join('\n');
}

/**
 * Title, as much of the answer as fits in `maxSms`, then the source and a
 * signature. Cuts between sentences; only a first sentence that is too long
 * on its own is cut between words.
 */
export function composeShare(
  chunk: Pick<Chunk, 'title' | 'text' | 'source' | 'url' | 'lang' | 'kind' | 'year'>,
  maxSms = MAX_SMS,
): ShareDraft {
  const labels = LABELS[chunk.lang];
  // An imagined exhibit keeps its label even when the answer is shortened.
  const head = chunk.kind === 'imagined' ? `${chunk.title}\n${imaginedLabel(chunk.lang, chunk.year)}` : chunk.title;
  const foot = [`${labels.source}: ${chunk.source}`, chunk.url ?? '', labels.signature].filter(Boolean).join('\n');
  const body = units(chunk.text);
  const fits = (b: typeof body): CheapestText | null => {
    const result = cheapest(assemble(head, b, foot), chunk.lang);
    return result.sms.segments <= maxSms ? result : null;
  };

  let kept: typeof body = [];
  let best: CheapestText | null = null;
  for (const unit of body) {
    const next = fits([...kept, unit]);
    if (!next) break;
    kept = [...kept, unit];
    best = next;
  }

  if (!best && body.length) {
    // Even the first sentence is too long: keep as many of its words as fit.
    const words = body[0].text.split(/\s+/);
    for (let n = words.length - 1; n > 0 && !best; n--) {
      const trial = [{ text: `${words.slice(0, n).join(' ')}...`, line: true }];
      best = fits(trial);
    }
  }

  const final = best ?? cheapest(assemble(head, [], foot), chunk.lang);
  return { ...final, lang: chunk.lang, complete: kept.length === body.length };
}

/** Opens the SMS app with the text ("sms:?&body=" works on Android and iOS). */
export const smsHref = (text: string): string => `sms:?&body=${encodeURIComponent(text)}`;

export const whatsappHref = (text: string): string => `https://wa.me/?text=${encodeURIComponent(text)}`;
