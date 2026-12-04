import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AskQuestion } from '../src/application/ask-question.ts';
import { classify, THRESHOLDS } from '../src/domain/answer-policy.ts';
import { buildPack, parseDoc } from '../src/domain/markdown-doc.ts';
import type { Lang } from '../src/domain/types.ts';
import { MiniSearchRetriever } from '../src/infrastructure/minisearch-retriever.ts';

// End-to-end over the real sample content: domain + MiniSearch adapter.
const dir = join(import.meta.dirname, '..', 'content', 'docs');
const docs = readdirSync(dir)
  .filter((f) => f.endsWith('.md'))
  .map((f) => parseDoc(readFileSync(join(dir, f), 'utf8'), f));
const ask = new AskQuestion(new MiniSearchRetriever(buildPack(docs)));
const run = (q: string, lang: Lang = 'fr') => ask.execute(q, lang);

describe('classify', () => {
  it('maps confidence to answer / partial / unknown', () => {
    expect(classify(1)).toBe('answer');
    expect(classify(THRESHOLDS.answer)).toBe('answer');
    expect(classify(THRESHOLDS.partial)).toBe('partial');
    expect(classify(0.1)).toBe('unknown');
  });
});

describe('AskQuestion (feature 1: answers with sources)', () => {
  it.each([
    ['Comment créer un mot de passe solide ?', 'fr', 'mot-de-passe-fr'],
    ['quelqu’un me demande mon code PIN par SMS', 'fr', 'arnaques-sms-fr'],
    ['comment économiser mes données mobiles', 'fr', 'economiser-donnees-fr'],
    ['كيف أنشئ كلمة سر قوية؟', 'ar', 'kalimat-sir-ar'],
    ['رسالة احتيال تطلب الرمز', 'ar', 'ihtiyal-ar'],
    ['how do I use the app offline', 'en', 'dalil-offline-en'],
  ] as const)('"%s" → %s', async (question, lang, docId) => {
    const answer = await run(question, lang);
    expect(answer.kind).toBe('answer');
    expect(answer.best?.docId).toBe(`${docId}`);
    expect(answer.best?.source).toBeTruthy();
  });

  it('tolerates missing accents, diacritics and small typos', async () => {
    expect((await run('economiser donnees mobile')).best?.docId).toBe('economiser-donnees-fr');
    expect((await run('كَلِمَةُ السِّرِّ', 'ar')).best?.docId).toBe('kalimat-sir-ar');
    expect((await run('mot de pase solide')).best?.docId).toBe('mot-de-passe-fr');
  });

  it('prefers the interface language when the same topic exists in several', async () => {
    expect((await run('scam sms code', 'en')).best?.lang).toBe('en');
  });

  it('lists other documents as "see also", never the answer itself', async () => {
    const answer = await run('arnaque code sms');
    expect(answer.related.map((c) => c.docId)).not.toContain(answer.best?.docId);
  });
});

describe('AskQuestion (feature 3: honest "I don\'t know")', () => {
  it.each([
    'Quelle est la capitale du Japon ?',
    'recette du thé à la menthe',
    'what is the weather tomorrow',
    'ما هي عاصمة اليابان',
  ])('"%s" → unknown', async (question) => {
    const answer = await run(question);
    expect(answer.kind).toBe('unknown');
    expect(answer.best).toBeNull();
  });

  it('treats stopword-only and empty questions as unknown', async () => {
    expect((await run('comment le la')).kind).toBe('unknown');
    expect((await run('   ')).kind).toBe('unknown');
  });

  it('reports a partial match when only part of the question is covered', async () => {
    const answer = await run('mot de passe pour la banque du chameau');
    expect(answer.kind).toBe('partial');
    expect(answer.best?.docId).toBe('mot-de-passe-fr');
  });
});

describe('MiniSearchRetriever (vocabulary equivalents)', () => {
  const doc = (id: string, title: string, text: string) =>
    parseDoc(`---\nid: ${id}\ntitle: ${title}\nlang: fr\nsource: test\nroom: hall\nkind: guide\n---\n\n## ${title}\n\n${text}\n`, `${id}.md`);
  const pack = buildPack([
    doc('scam', 'Un SMS suspect', 'Un message de Bankily demande votre code.'),
    doc('pay', 'Paiement mobile', 'Le paiement mobile sert à payer.'),
  ]);
  const synonyms = [{ term: 'bankily', means: ['paiement mobile'] }];

  // Without the lower weight of equivalents, "pay" (matched only through
  // "bankily" → "paiement mobile") outranks "scam" (all the user's words).
  it("ranks the user's own words above an equivalent", async () => {
    const answer = await new AskQuestion(new MiniSearchRetriever(pack), { synonyms }).execute('message suspect bankily', 'fr');
    expect(answer.best?.docId).toBe('scam');
  });
});
