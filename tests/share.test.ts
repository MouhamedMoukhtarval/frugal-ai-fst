import { describe, expect, it } from 'vitest';
import { AssistantStore } from '../src/application/assistant-store.ts';
import { LocalStoragePreferences } from '../src/infrastructure/local-storage-preferences.ts';
import { LocalStorageStats } from '../src/infrastructure/local-storage-stats.ts';
import { createMiniSearchRetriever } from '../src/infrastructure/minisearch-retriever.ts';
import { FakeConnectivity, FakeRemote, FakeShare, MemoryCache, release } from './fakes.ts';
import {
  cheapest,
  composeShare,
  foldAccents,
  plainPunctuation,
  smsHref,
  smsInfo,
  whatsappHref,
} from '../src/domain/share.ts';

describe('smsInfo (3GPP TS 23.038)', () => {
  it('counts GSM-7: 160 in one SMS, then 153 per part', () => {
    expect(smsInfo('a'.repeat(160))).toEqual({ encoding: 'gsm7', units: 160, segments: 1 });
    expect(smsInfo('a'.repeat(161)).segments).toBe(2);
    expect(smsInfo('a'.repeat(306)).segments).toBe(2);
    expect(smsInfo('a'.repeat(307)).segments).toBe(3);
  });

  it('counts escaped characters twice (€, [, ...)', () => {
    expect(smsInfo('€'.repeat(80))).toEqual({ encoding: 'gsm7', units: 160, segments: 1 });
    expect(smsInfo('€'.repeat(81)).segments).toBe(2);
  });

  it('keeps é, è, à in GSM-7 but switches to UCS-2 for ê', () => {
    expect(smsInfo('Été à côté').encoding).toBe('ucs2');
    expect(smsInfo('Été à la plage, très bien').encoding).toBe('gsm7');
  });

  it('counts UCS-2: 70 in one SMS, then 67 per part (Arabic)', () => {
    expect(smsInfo('ب'.repeat(70))).toEqual({ encoding: 'ucs2', units: 70, segments: 1 });
    expect(smsInfo('ب'.repeat(71)).segments).toBe(2);
    expect(smsInfo('ب'.repeat(135)).segments).toBe(3);
  });

  it('returns 0 parts for an empty text', () => {
    expect(smsInfo('').segments).toBe(0);
  });
});

describe('cheapest text', () => {
  it('always replaces typographic punctuation, which forces UCS-2', () => {
    expect(plainPunctuation('l’accès — « oui »… !')).toBe('l\'accès - " oui "... !');
  });

  it('folds only characters GSM-7 lacks', () => {
    expect(foldAccents('même façon, cœur, été, où')).toBe('meme facon, coeur, été, où');
  });

  it('simplifies accents only when it saves at least one SMS', () => {
    const long = `Le même ${'mot '.repeat(30)}`; // ~130 chars: 2 SMS in UCS-2, 1 in GSM-7
    const r = cheapest(long, 'fr');
    expect(r.sms).toMatchObject({ encoding: 'gsm7', segments: 1 });
    expect(r.simplifiedFrom).toBe(2);
    expect(r.text).toContain('meme');

    const short = cheapest('Le même mot', 'fr'); // 1 SMS either way: keep the accent
    expect(short.text).toBe('Le même mot');
    expect(short.simplifiedFrom).toBeNull();
  });

  it('never folds Arabic', () => {
    expect(cheapest('كلمة السر', 'ar')).toMatchObject({ simplifiedFrom: null, sms: { encoding: 'ucs2' } });
  });
});

describe('composeShare', () => {
  const chunk = {
    title: 'Créer un mot de passe solide',
    source: 'Fiche Dalil',
    lang: 'fr' as const,
    text:
      'Un mot de passe par compte. Si un site est piraté, les pirates essaient le même mot de passe ailleurs.\n\n' +
      '- Au moins 12 caractères\n- Une phrase facile à retenir\n\n' +
      'Activez la validation en deux étapes quand elle est proposée. '.repeat(6),
  };

  it('keeps title, source and signature, and stays within 3 SMS', () => {
    const draft = composeShare(chunk);
    expect(draft.text.startsWith('Créer un mot de passe solide\n') || draft.text.startsWith('Creer')).toBe(true);
    expect(draft.text).toContain('Source: Fiche Dalil');
    expect(draft.text.endsWith('Via Dalil, assistant hors ligne')).toBe(true);
    expect(draft.sms.segments).toBeLessThanOrEqual(3);
    expect(draft.complete).toBe(false);
  });

  it('cuts between sentences and keeps list items on their own lines', () => {
    const draft = composeShare(chunk);
    expect(draft.text).toContain('\n- Au moins 12 caractères\n- Une phrase facile à retenir');
    expect(draft.text).not.toMatch(/étapes quand elle$/m);
  });

  it('sends a short answer complete, in one SMS', () => {
    const draft = composeShare({ ...chunk, text: 'Un mot de passe par compte.' });
    expect(draft.complete).toBe(true);
    expect(draft.sms.segments).toBe(1);
  });

  it('cuts a single over-long sentence between words', () => {
    const draft = composeShare({ ...chunk, text: `${'mot '.repeat(200)}fin.` }, 1);
    expect(draft.sms.segments).toBe(1);
    expect(draft.text).toMatch(/mot\.\.\.\nSource/);
  });

  it('labels the source in the answer language', () => {
    const draft = composeShare({ title: 'كلمة السر', text: 'استعمل كلمة سر طويلة.', source: 'دليل', lang: 'ar' });
    expect(draft.text).toBe('كلمة السر\nاستعمل كلمة سر طويلة.\nالمصدر: دليل\nعبر دليل، مساعد دون إنترنت');
    expect(draft.sms.encoding).toBe('ucs2');
  });

  it('adds the source URL when there is one', () => {
    const draft = composeShare({ ...chunk, text: 'Court.', url: 'https://cyber.gouv.fr/x' });
    expect(draft.text).toContain('Source: Fiche Dalil\nhttps://cyber.gouv.fr/x\n');
  });

  it('keeps the imagined label of an exhibit, even when shortened', () => {
    const exhibit = { ...chunk, kind: 'imagined' as const, year: 2041, text: `${'mot '.repeat(200)}fin.` };
    expect(composeShare(exhibit, 1).text).toMatch(/\nSouvenir du futur, imaginé \(2041\)\n/);
    expect(composeShare({ ...chunk, kind: 'real' as const, year: 2007, text: 'Court.' }).text).not.toMatch(/imaginé/);
  });
});

describe('links', () => {
  it('encodes the body for SMS and WhatsApp', () => {
    expect(smsHref('a b\n&')).toBe('sms:?&body=a%20b%0A%26');
    expect(whatsappHref('é')).toBe('https://wa.me/?text=%C3%A9');
  });
});

describe('AssistantStore sharing', () => {
  const makeStore = async () => {
    const share = new FakeShare();
    const store = new AssistantStore(
      {
        remote: new FakeRemote(release([{ id: 'a', body: 'Un mot de passe par compte. Au moins 12 caractères.' }])),
        cache: new MemoryCache(),
        connectivity: new FakeConnectivity(true),
        createRetriever: createMiniSearchRetriever,
        stats: new LocalStorageStats(null),
        preferences: new LocalStoragePreferences(null),
        share,
      },
      'fr',
    );
    await store.init();
    await store.ask('mot de passe');
    return { store, share, turnId: store.state.turns[0].id };
  };

  it('drafts the answer as an SMS and hands the same text to the chosen channel', async () => {
    const { store, share, turnId } = await makeStore();
    const draft = store.shareDraft(turnId);
    expect(draft?.text).toBe('Title a\nUn mot de passe par compte. Au moins 12 caractères.\nSource: Src a\nVia Dalil, assistant hors ligne');
    expect(draft?.sms).toMatchObject({ encoding: 'gsm7', segments: 1 });

    expect(await store.share(turnId, 'copy')).toBe(true);
    expect(await store.share(turnId, 'native')).toBe(true);
    expect(share.copied).toEqual([draft?.text]);
    expect(share.shared).toEqual([{ text: draft?.text, title: 'Title a' }]);
  });

  it('has nothing to share for an unknown turn', async () => {
    const { store } = await makeStore();
    expect(store.shareDraft(999)).toBeNull();
    expect(await store.share(999, 'copy')).toBe(false);
  });
});
