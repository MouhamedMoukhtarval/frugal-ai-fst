import { isLang, type Lang } from '../domain/types.ts';

export interface Strings {
  langName: string;
  langGroup: string;
  tagline: string;
  statusOnlineReady: string;
  statusOnlinePreparing: string;
  statusOfflineReady: string;
  statusOfflineNotReady: string;
  loading: string;
  errorTitle: string;
  errorBody: string;
  retry: string;
  emptyTitle: string;
  emptyBody: string;
  topicsLabel: string;
  askLabel: string;
  askPlaceholder: string;
  askButton: string;
  searching: string;
  youAsked: string;
  matchStrong: string;
  matchPartial: string;
  partialNote: string;
  unknownTitle: string;
  unknownBody: string;
  unknownNoTopics: string;
  sourceLabel: string;
  seeAlso: string;
  foundIn: (ms: string) => string;
  examplesLabel: string;
  badgeUnknown: string;
  trustQuoted: string;
  privacyHint: string;
  openSource: string;
  syncChecking: string;
  syncFirst: (docs: number, size: string) => string;
  syncUpToDate: (docs: number) => string;
  syncUpdated: (changed: number, downloaded: string, total: string) => string;
  syncFailed: string;
  syncOffline: (docs: number) => string;
}

const fr: Strings = {
  langName: 'Français',
  langGroup: 'Langue',
  tagline: 'Assistant hors ligne',
  statusOnlineReady: 'Connecté. Fonctionne aussi hors ligne.',
  statusOnlinePreparing: 'Connecté. Préparation du mode hors ligne…',
  statusOfflineReady: 'Hors ligne. Les réponses viennent de cet appareil.',
  statusOfflineNotReady: 'Hors ligne. Connectez-vous une fois pour activer le mode hors ligne.',
  loading: 'Chargement des documents…',
  errorTitle: "Les documents n'ont pas pu être chargés.",
  errorBody:
    "Vérifiez votre connexion puis réessayez. Après un premier chargement réussi, l'assistant fonctionne sans Internet.",
  retry: 'Réessayer',
  emptyTitle: 'Posez votre question',
  emptyBody:
    'Les réponses viennent de documents enregistrés sur cet appareil. Elles restent disponibles sans Internet.',
  topicsLabel: 'Sujets disponibles',
  askLabel: 'Votre question',
  askPlaceholder: 'Ex. : comment créer un mot de passe solide ?',
  askButton: 'Demander',
  searching: 'Recherche…',
  youAsked: 'Votre question',
  matchStrong: 'Correspondance forte',
  matchPartial: 'Correspondance partielle',
  partialNote: "Réponse la plus proche trouvée. Vérifiez qu'elle correspond à votre question.",
  unknownTitle: "Je n'ai pas trouvé de réponse fiable dans mes documents.",
  unknownBody: "Essayez avec d'autres mots, ou choisissez un sujet proche :",
  unknownNoTopics: "Essayez avec d'autres mots.",
  sourceLabel: 'Source',
  seeAlso: 'Voir aussi',
  foundIn: (ms) => `Trouvé en ${ms} ms`,
  examplesLabel: 'Essayez par exemple',
  badgeUnknown: 'Pas de réponse fiable',
  trustQuoted: 'Texte cité du document, non généré.',
  privacyHint: 'Vos questions restent sur cet appareil.',
  openSource: 'Ouvrir la source',
  syncChecking: 'Recherche de mises à jour…',
  syncFirst: (n, size) => `${n} documents enregistrés pour l'usage hors ligne (${size}).`,
  syncUpToDate: (n) => `Documents à jour (${n}).`,
  syncUpdated: (n, dl, total) =>
    `${n} ${n > 1 ? 'documents mis à jour' : 'document mis à jour'} : ${dl} téléchargés sur ${total}.`,
  syncFailed: 'Mise à jour impossible. Les documents enregistrés restent disponibles.',
  syncOffline: (n) => `Hors ligne : ${n} documents enregistrés sur l'appareil.`,
};

const en: Strings = {
  langName: 'English',
  langGroup: 'Language',
  tagline: 'Offline assistant',
  statusOnlineReady: 'Connected. Also works offline.',
  statusOnlinePreparing: 'Connected. Preparing offline mode…',
  statusOfflineReady: 'Offline. Answers come from this device.',
  statusOfflineNotReady: 'Offline. Connect once to turn on offline mode.',
  loading: 'Loading documents…',
  errorTitle: 'The documents could not be loaded.',
  errorBody:
    'Check your connection and try again. After one successful load, the assistant works without internet.',
  retry: 'Try again',
  emptyTitle: 'Ask your question',
  emptyBody:
    'Answers come from documents stored on this device. They stay available without internet.',
  topicsLabel: 'Available topics',
  askLabel: 'Your question',
  askPlaceholder: 'E.g. how do I create a strong password?',
  askButton: 'Ask',
  searching: 'Searching…',
  youAsked: 'Your question',
  matchStrong: 'Strong match',
  matchPartial: 'Partial match',
  partialNote: 'Closest answer found. Check that it matches your question.',
  unknownTitle: 'I did not find a reliable answer in my documents.',
  unknownBody: 'Try other words, or pick a related topic:',
  unknownNoTopics: 'Try other words.',
  sourceLabel: 'Source',
  seeAlso: 'See also',
  foundIn: (ms) => `Found in ${ms} ms`,
  examplesLabel: 'Try asking',
  badgeUnknown: 'No reliable answer',
  trustQuoted: 'Quoted from the document, not generated.',
  privacyHint: 'Your questions stay on this device.',
  openSource: 'Open the source',
  syncChecking: 'Checking for updates…',
  syncFirst: (n, size) => `${n} documents saved for offline use (${size}).`,
  syncUpToDate: (n) => `Documents up to date (${n}).`,
  syncUpdated: (n, dl, total) =>
    `${n} ${n > 1 ? 'documents' : 'document'} updated: ${dl} downloaded out of ${total}.`,
  syncFailed: 'Update failed. Saved documents are still available.',
  syncOffline: (n) => `Offline: ${n} documents saved on this device.`,
};

const ar: Strings = {
  langName: 'العربية',
  langGroup: 'اللغة',
  tagline: 'مساعد يعمل بدون إنترنت',
  statusOnlineReady: 'متصل. يعمل أيضاً بدون إنترنت.',
  statusOnlinePreparing: 'متصل. جارٍ تجهيز الوضع بدون إنترنت…',
  statusOfflineReady: 'غير متصل. الإجابات من هذا الجهاز.',
  statusOfflineNotReady: 'غير متصل. اتصل مرة واحدة لتفعيل الوضع بدون إنترنت.',
  loading: 'جارٍ تحميل الوثائق…',
  errorTitle: 'تعذّر تحميل الوثائق.',
  errorBody: 'تحقق من اتصالك ثم أعد المحاولة. بعد أول تحميل ناجح، يعمل المساعد بدون إنترنت.',
  retry: 'إعادة المحاولة',
  emptyTitle: 'اطرح سؤالك',
  emptyBody: 'الإجابات مأخوذة من وثائق محفوظة على هذا الجهاز، وتبقى متاحة بدون إنترنت.',
  topicsLabel: 'المواضيع المتاحة',
  askLabel: 'سؤالك',
  askPlaceholder: 'مثال: كيف أنشئ كلمة سر قوية؟',
  askButton: 'اسأل',
  searching: 'جارٍ البحث…',
  youAsked: 'سؤالك',
  matchStrong: 'تطابق قوي',
  matchPartial: 'تطابق جزئي',
  partialNote: 'هذه أقرب إجابة وجدتها. تأكد أنها تجيب عن سؤالك.',
  unknownTitle: 'لم أجد إجابة موثوقة في وثائقي.',
  unknownBody: 'جرّب كلمات أخرى، أو اختر موضوعاً قريباً:',
  unknownNoTopics: 'جرّب كلمات أخرى.',
  sourceLabel: 'المصدر',
  seeAlso: 'انظر أيضاً',
  foundIn: (ms) => `وُجدت في ${ms} ملي ثانية`,
  examplesLabel: 'جرّب مثلاً',
  badgeUnknown: 'لا توجد إجابة موثوقة',
  trustQuoted: 'نص مقتبس من الوثيقة، وليس مولَّداً.',
  privacyHint: 'أسئلتك تبقى على هذا الجهاز.',
  openSource: 'فتح المصدر',
  syncChecking: 'جارٍ البحث عن تحديثات…',
  syncFirst: (n, size) => `حُفظت ${n} وثيقة للاستعمال بدون إنترنت (${size}).`,
  syncUpToDate: (n) => `الوثائق محدّثة (${n}).`,
  syncUpdated: (n, dl, total) => `حُدّثت ${n} وثيقة: نُزّل ${dl} من أصل ${total}.`,
  syncFailed: 'تعذّر التحديث. الوثائق المحفوظة ما زالت متاحة.',
  syncOffline: (n) => `غير متصل: ${n} وثيقة محفوظة على الجهاز.`,
};

export const STRINGS: Record<Lang, Strings> = { fr, en, ar };

export const dirOf = (lang: Lang): 'rtl' | 'ltr' => (lang === 'ar' ? 'rtl' : 'ltr');

/** Explicit choice, else the browser's language, else French. */
export function detectLang(explicit?: string | null): Lang {
  if (isLang(explicit)) return explicit;
  for (const tag of navigator.languages ?? [navigator.language]) {
    const base = tag.slice(0, 2).toLowerCase();
    if (isLang(base)) return base;
  }
  return 'fr';
}

/** Byte count as a localized kilobyte size, e.g. "4,2 ko" / "4.2 kB". */
export function formatSize(bytes: number, lang: Lang): string {
  return new Intl.NumberFormat(lang, {
    style: 'unit',
    unit: 'kilobyte',
    maximumFractionDigits: 1,
  }).format(bytes / 1000);
}
