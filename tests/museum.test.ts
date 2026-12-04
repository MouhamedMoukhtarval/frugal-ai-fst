import { describe, expect, it } from 'vitest';
import { parseDoc, DocFormatError, chunkDoc } from '../src/domain/markdown-doc.ts';
import { assertRooms, imaginedLabel, MuseumFormatError, parseRooms } from '../src/domain/museum.ts';

const doc = (fields: string) =>
  parseDoc(`---\nid: x\ntitle: X\nlang: fr\nsource: S\n${fields}\n---\nBody.\n`, 'x.md');

describe('exhibit front matter', () => {
  it('requires a room and a kind', () => {
    expect(() => doc('kind: guide')).toThrow(/room/);
    expect(() => doc('room: hall')).toThrow(/kind/);
    expect(() => doc('room: hall\nkind: fact')).toThrow(/real, imagined or guide/);
    expect(() => doc('room: Hall A\nkind: guide')).toThrow(DocFormatError);
  });

  it('accepts a real exhibit from 2006 to today with a source link', () => {
    const real = doc('room: hall\nkind: real\nyear: 2007\nurl: https://example.org/a');
    expect(real).toMatchObject({ room: 'hall', kind: 'real', year: 2007 });
    expect(chunkDoc(real)[0]).toMatchObject({ room: 'hall', kind: 'real', year: 2007 });
  });

  it('refuses a real exhibit without a year, without a link, or in the future', () => {
    expect(() => doc('room: hall\nkind: real\nurl: https://e.org')).toThrow(/needs a "year"/);
    expect(() => doc('room: hall\nkind: real\nyear: 2010')).toThrow(/"url"/);
    expect(() => doc('room: hall\nkind: real\nyear: 2030\nurl: https://e.org')).toThrow(/use kind "imagined"/);
  });

  it('keeps imagined exhibits after today and inside the museum years', () => {
    expect(doc('room: hall\nkind: imagined\nyear: 2041')).toMatchObject({ kind: 'imagined', year: 2041 });
    expect(() => doc('room: hall\nkind: imagined\nyear: 2020')).toThrow(/use kind "real"/);
    expect(() => doc('room: hall\nkind: imagined\nyear: 2050')).toThrow(/2006 to 2046/);
    expect(() => doc('room: hall\nkind: imagined\nyear: soon')).toThrow(/2006 to 2046/);
    expect(() => doc('room: hall\nkind: imagined')).toThrow(/needs a "year"/);
  });

  it('lets a guide go without a year', () => {
    expect(doc('room: hall\nkind: guide').year).toBeUndefined();
  });
});

describe('rooms', () => {
  const title = { fr: 'Salle', ar: 'قاعة', en: 'Room' };

  it('validates and sorts rooms', () => {
    const rooms = parseRooms({ rooms: [{ id: 'b', title, order: 2 }, { id: 'a', title, order: 1 }] });
    expect(rooms.map((r) => r.id)).toEqual(['a', 'b']);
  });

  it('rejects bad rooms', () => {
    expect(() => parseRooms({ rooms: [] })).toThrow(MuseumFormatError);
    expect(() => parseRooms({ rooms: [{ id: 'a', title: { fr: 'Salle' }, order: 1 }] })).toThrow(/title.ar/);
    expect(() => parseRooms({ rooms: [{ id: 'a', title, order: 1 }, { id: 'a', title, order: 2 }] })).toThrow(/twice/);
    expect(() => parseRooms({ rooms: [{ id: 'a', title }] })).toThrow(/order/);
  });

  it('refuses a document in a room that does not exist', () => {
    const rooms = parseRooms({ rooms: [{ id: 'hall', title, order: 1 }] });
    expect(() => assertRooms([{ id: 'x', room: 'hall' }], rooms)).not.toThrow();
    expect(() => assertRooms([{ id: 'x', room: 'attic' }], rooms)).toThrow(/x \("attic"\)/);
  });
});

describe('imaginedLabel', () => {
  it('says "imagined" in every language', () => {
    expect(imaginedLabel('fr', 2041)).toBe('Souvenir du futur, imaginé (2041)');
    expect(imaginedLabel('en', undefined)).toBe('Memory from the future, imagined');
    expect(imaginedLabel('ar', 2041)).toBe('ذكرى من المستقبل، من الخيال (2041)');
  });
});
