/**
 * The national subject: a museum of humanity's achievements, 2006–2046.
 *
 * Every document belongs to a room and says what kind of content it is:
 *   real      an achievement from 2006 up to today, with a verifiable source link;
 *   imagined  a "memory from the future" (after today, up to 2046), always
 *             labelled as imagined wherever it is shown, shared or read aloud;
 *   guide     practical advice (no exhibit date needed).
 */
import { isLang, LANGS, type ExhibitKind, type Lang, type Room } from './types.ts';

export const MUSEUM = { first: 2006, present: 2026, last: 2046 } as const;

export const EXHIBIT_KINDS: readonly ExhibitKind[] = ['real', 'imagined', 'guide'];

export const isExhibitKind = (value: string): value is ExhibitKind => (EXHIBIT_KINDS as readonly string[]).includes(value);

export class MuseumFormatError extends Error {}

const SLUG = /^[a-z0-9-]+$/;

/**
 * Check the museum fields of a document's front matter; returns the error
 * message, or null when they are valid.
 */
export function exhibitError(kind: ExhibitKind, year: number | undefined, url: string | undefined): string | null {
  if (year !== undefined && (!Number.isInteger(year) || year < MUSEUM.first || year > MUSEUM.last)) {
    return `year must be a whole year from ${MUSEUM.first} to ${MUSEUM.last}`;
  }
  if (kind === 'real') {
    if (year === undefined) return 'a real exhibit needs a "year"';
    if (year > MUSEUM.present) return `a real exhibit cannot be after ${MUSEUM.present}: use kind "imagined"`;
    if (!url) return 'a real exhibit needs a "url" to its verifiable source';
  }
  if (kind === 'imagined') {
    if (year === undefined) return 'an imagined exhibit needs a "year"';
    if (year <= MUSEUM.present) return `an imagined exhibit is after ${MUSEUM.present}: use kind "real" with a source`;
  }
  return null;
}

/** The label that goes with imagined content everywhere it appears. */
export function imaginedLabel(lang: Lang, year: number | undefined): string {
  const when = year === undefined ? '' : ` (${year})`;
  const labels: Record<Lang, string> = {
    fr: 'Souvenir du futur, imaginé',
    en: 'Memory from the future, imagined',
    ar: 'ذكرى من المستقبل، من الخيال',
  };
  return labels[lang] + when;
}

/** Validate content/rooms.json: { "rooms": [{ "id", "title": { fr, ar, en }, "order" }] }. */
export function parseRooms(raw: unknown, source = 'rooms file'): Room[] {
  const rooms = (raw as { rooms?: unknown })?.rooms;
  if (!Array.isArray(rooms) || !rooms.length) throw new MuseumFormatError(`${source}: "rooms" must be a non-empty list`);
  const seen = new Set<string>();
  return rooms
    .map((room, i) => {
      const { id, title, order } = (room ?? {}) as { id?: unknown; title?: unknown; order?: unknown };
      const where = `${source}, room ${i + 1}`;
      if (typeof id !== 'string' || !SLUG.test(id)) throw new MuseumFormatError(`${where}: "id" must use a-z, 0-9 and "-" only`);
      if (seen.has(id)) throw new MuseumFormatError(`${where}: "${id}" is listed twice`);
      seen.add(id);
      const titles = (title ?? {}) as Record<string, unknown>;
      for (const lang of LANGS) {
        if (typeof titles[lang] !== 'string' || !(titles[lang] as string).trim()) {
          throw new MuseumFormatError(`${where}: "title.${lang}" must be a non-empty text`);
        }
      }
      if (Object.keys(titles).some((k) => !isLang(k))) throw new MuseumFormatError(`${where}: "title" only takes fr, ar, en`);
      if (typeof order !== 'number' || !Number.isFinite(order)) throw new MuseumFormatError(`${where}: "order" must be a number`);
      return { id, title: titles as Record<Lang, string>, order };
    })
    .sort((a, b) => a.order - b.order);
}

/** Every document must be in a room that exists. */
export function assertRooms(docs: readonly { id: string; room: string }[], rooms: readonly Room[]): void {
  const ids = new Set(rooms.map((r) => r.id));
  const lost = docs.filter((d) => !ids.has(d.room));
  if (lost.length) {
    throw new MuseumFormatError(
      `unknown room for ${lost.map((d) => `${d.id} ("${d.room}")`).join(', ')}; rooms: ${[...ids].join(', ')}`,
    );
  }
}
