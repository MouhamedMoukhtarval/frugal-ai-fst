import { describe, expect, it } from 'vitest';
import { normalizeText, processTerm, queryTerms, stem } from '../src/domain/text.ts';

describe('normalizeText', () => {
  it('strips French accents and lowercases', () => {
    expect(normalizeText('Économiser les DONNÉES')).toBe('economiser les donnees');
  });

  it('removes Arabic diacritics and unifies alef/hamza variants', () => {
    expect(normalizeText('أَهْلاً')).toBe('اهلا');
    expect(normalizeText('إنترنت')).toBe('انترنت');
    expect(normalizeText('آمن')).toBe('امن');
  });

  it('unifies ta marbuta, alef maqsura, tatweel and Arabic-Indic digits', () => {
    expect(normalizeText('كلمـــة')).toBe('كلمه');
    expect(normalizeText('على')).toBe('علي');
    expect(normalizeText('١٢')).toBe('12');
  });
});

describe('processTerm', () => {
  it('drops stopwords in all three languages and single letters', () => {
    expect(processTerm('comment')).toBeNull();
    expect(processTerm('the')).toBeNull();
    expect(processTerm('كيف')).toBeNull();
    expect(processTerm('l')).toBeNull();
  });

  it('strips the Arabic article so الهاتف and هاتف match', () => {
    expect(processTerm('الهاتف')).toBe(processTerm('هاتف'));
    expect(processTerm('بالهاتف')).toBe('هاتف');
  });

  it('treats singular and plural alike', () => {
    expect(processTerm('mots')).toBe(processTerm('mot'));
    expect(processTerm('passwords')).toBe(processTerm('password'));
    expect(stem('pass')).toBe('pass');
  });
});

describe('queryTerms', () => {
  it('keeps unique meaningful terms and splits on apostrophes and Arabic punctuation', () => {
    expect(queryTerms("Comment protéger l'identité ?")).toEqual(['proteger', 'identite']);
    expect(queryTerms('كيف أحمي كلمة السر؟')).toEqual(['احمي', 'كلمه', 'سر']);
  });
});
