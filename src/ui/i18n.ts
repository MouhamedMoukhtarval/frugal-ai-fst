import { isLang, type Lang } from '../domain/types.ts';

/** "Mesures" panel: live measurements of speed, weight, network and device. */
export interface MeasureStrings {
  tab: string;
  savingsTab: string;
  title: string;
  intro: string;
  speed: string;
  weight: string;
  network: string;
  device: string;
  ready: string;
  index: string;
  answerMedian: (n: string) => string;
  answerP95: string;
  noAnswers: string;
  runTest: (n: string) => string;
  running: string;
  testTotal: (n: string) => string;
  testMedian: string;
  testP95: string;
  code: string;
  compressed: (size: string) => string;
  codeNow: string;
  fromDevice: string;
  docs: (n: string) => string;
  storage: string;
  heap: string;
  requests: string;
  received: string;
  cpu: string;
  cores: (n: string) => string;
  ram: string;
  ramValue: (n: string) => string;
  connection: string;
  saveData: string;
  offline: string;
  unavailable: string;
  copy: string;
  copied: string;
  copyFailed: string;
}

export interface Strings {
  langName: string;
  /** Short visible label in the language switch (the full name stays in the accessible name). */
  langShort: string;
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
  /** Caption of the home-screen constellation: stars lit by questions asked, out of `total`. */
  constellation: (lit: number, total: number, questions: number) => string;
  topicsLabel: string;
  askLabel: string;
  askPlaceholder: string;
  askButton: string;
  searching: string;
  youAsked: string;
  matchStrong: string;
  matchPartial: string;
  partialNote: string;
  /** The visitor is in a room; the answer comes from another room of the museum. */
  otherRoomNote: string;
  /** Before the list of dialect words recognized in the question. */
  understood: string;
  /** Before other sections of the same document shown with an answer. */
  alsoInDoc: string;
  unknownTitle: string;
  unknownBody: string;
  unknownNoTopics: string;
  sourceLabel: string;
  seeAlso: string;
  examplesLabel: string;
  badgeUnknown: string;
  trustQuoted: string;
  privacyHint: string;
  openSource: string;
  listen: string;
  listenStop: string;
  /** Accessible name while reading: names what is being read. */
  listenStopLabel: (title: string) => string;
  share: string;
  measures: MeasureStrings;
  /** Characters typed out of the maximum, e.g. "263/300". */
  charCount: (n: number, max: number) => string;
  shareLabel: (title: string) => string;
  shareTitle: string;
  shareIntro: string;
  sharePreview: string;
  /** e.g. "Costs 2 SMS (245 characters)"; numbers come formatted. */
  shareCost: (sms: string, chars: string) => string;
  shareSimplified: (now: string, before: string) => string;
  shareShortened: (max: string) => string;
  shareSms: string;
  shareWhatsapp: string;
  shareCopy: string;
  shareCopied: string;
  shareCopyFailed: string;
  shareMore: string;
  listenLabel: (title: string) => string;
  syncChecking: string;
  syncFirst: (docs: number, size: string) => string;
  syncUpToDate: (docs: number) => string;
  syncUpdated: (changed: number, downloaded: string, total: string) => string;
  syncFailed: string;
  syncOffline: (docs: number) => string;
  receiptNetwork: string;
  receiptCompute: string;
  receiptEnergy: string;
  receiptRatio: (times: string) => string;
  receiptDetails: string;
  savingsOpen: string;
  savingsTitle: string;
  savingsSince: (date: string) => string;
  savingsEmpty: string;
  rowQuestions: string;
  rowSentForAnswers: string;
  rowDeviceEnergy: string;
  rowCloudEnergy: string;
  rowSyncs: string;
  rowDownloaded: string;
  rowAvoided: string;
  rowStored: string;
  totalSaved: string;
  phoneEquivalent: (share: string) => string;
  motto: string;
  howTitle: string;
  howBody: string;
  refs: Record<'cloudPromptWh' | 'mobileWhPerMB' | 'phoneCpuWatts' | 'phoneBatteryWh', string>;
  close: string;
  displayOpen: string;
  displayTitle: string;
  textSizeLabel: string;
  textSizes: Record<'normal' | 'large' | 'xlarge', string>;
  contrastLabel: string;
  contrastOptions: Record<'system' | 'standard' | 'high', string>;
  displayNote: string;
  shortcutHint: string;
  announceAnswer: (title: string) => string;
  announcePartial: (title: string) => string;
  announceUnknown: string;
}

const fr: Strings = {
  langName: 'Français',
  langShort: 'FR',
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
  constellation: (lit, total, answers) =>
    lit === 0
      ? 'Chaque question allume une étoile de votre ciel.'
      : lit < total
        ? `${lit} étoile${lit > 1 ? 's' : ''} sur ${total} allumée${lit > 1 ? 's' : ''}. Chaque question en allume une.`
        : `Votre ciel est complet : ${answers} questions posées, toutes traitées sur cet appareil.`,
  topicsLabel: 'Sujets disponibles',
  askLabel: 'Votre question',
  askPlaceholder: 'Ex. : comment créer un mot de passe solide ?',
  askButton: 'Demander',
  searching: 'Recherche…',
  youAsked: 'Votre question',
  matchStrong: 'Correspondance forte',
  matchPartial: 'Correspondance partielle',
  partialNote: "Réponse la plus proche trouvée. Vérifiez qu'elle correspond à votre question.",
  otherRoomNote: "Pas dans cette salle : voici ce qu'en dit une autre salle du musée.",
  understood: 'Compris en hassaniya',
  alsoInDoc: 'Aussi dans cette fiche',
  unknownTitle: "Je n'ai pas trouvé de réponse fiable dans mes documents.",
  unknownBody: "Essayez avec d'autres mots, ou choisissez un sujet proche :",
  unknownNoTopics: "Essayez avec d'autres mots.",
  sourceLabel: 'Source',
  seeAlso: 'Voir aussi',
  examplesLabel: 'Essayez par exemple',
  badgeUnknown: 'Pas de réponse fiable',
  trustQuoted: 'Texte cité du document, non généré.',
  privacyHint: 'Vos questions restent sur cet appareil.',
  openSource: 'Ouvrir la source',
  listen: 'Écouter',
  listenStop: 'Arrêter',
  listenLabel: (title) => `Écouter la réponse : ${title}`,
  listenStopLabel: (title) => `Arrêter la lecture : ${title}`,
  share: 'Partager',
  measures: {
    tab: 'Mesures',
    savingsTab: 'Économies',
    title: 'Mesures en direct',
    intro: "Mesurées à l'instant dans ce navigateur, sur cet appareil. Rien n'est estimé.",
    speed: 'Vitesse',
    weight: 'Poids',
    network: 'Réseau',
    device: 'Cet appareil',
    ready: 'Prêt après',
    index: 'Index de recherche construit en',
    answerMedian: (n) => `Réponse médiane (${n} questions)`,
    answerP95: 'Réponse au 95e centile',
    noAnswers: 'Aucune question pour le moment.',
    runTest: (n) => `Lancer le test (${n} recherches)`,
    running: 'Test en cours…',
    testTotal: (n) => `Test : ${n} recherches en`,
    testMedian: 'Test : recherche médiane',
    testP95: 'Test : 95e centile',
    code: "Code de l'application",
    compressed: (size) => `${size} compressé`,
    codeNow: 'Code reçu par le réseau à ce chargement',
    fromDevice: "0 octet (déjà sur l'appareil)",
    docs: (n) => `Documents (${n})`,
    storage: "Stockage utilisé sur l'appareil",
    heap: 'Mémoire JavaScript',
    requests: 'Requêtes réseau pendant les réponses',
    received: "Documents reçus depuis l'ouverture",
    cpu: 'Processeur',
    cores: (n) => `${n} cœurs`,
    ram: 'Mémoire vive',
    ramValue: (n) => `≈ ${n} Go`,
    connection: 'Connexion',
    saveData: 'économie de données',
    offline: 'hors ligne',
    unavailable: 'non disponible',
    copy: 'Copier le rapport (JSON)',
    copied: 'Rapport copié.',
    copyFailed: 'Copie impossible.',
  },
  charCount: (n, max) => `${formatCount(n, 'fr')}/${formatCount(max, 'fr')} caractères`,
  shareLabel: (title) => `Partager la réponse : ${title}`,
  shareTitle: 'Partager cette réponse',
  shareIntro: 'Envoyez-la à un proche. Le SMS part même sans forfait internet.',
  sharePreview: 'Aperçu du message',
  shareCost: (sms, chars) => `Coûte ${sms} SMS (${chars} caractères)`,
  shareSimplified: (now, before) => `Accents simplifiés pour économiser : ${now} SMS au lieu de ${before}.`,
  shareShortened: (max) => `Réponse raccourcie pour tenir en ${max} SMS au plus.`,
  shareSms: 'Envoyer par SMS',
  shareWhatsapp: 'WhatsApp',
  shareCopy: 'Copier le texte',
  shareCopied: 'Texte copié.',
  shareCopyFailed: "Copie impossible : sélectionnez le texte de l'aperçu.",
  shareMore: 'Autres applications',
  syncChecking: 'Recherche de mises à jour…',
  syncFirst: (n, size) => `${n} documents enregistrés pour l'usage hors ligne (${size}).`,
  syncUpToDate: (n) => `Documents à jour (${n}).`,
  syncUpdated: (n, dl, total) =>
    `${n} ${n > 1 ? 'documents mis à jour' : 'document mis à jour'} : ${dl} téléchargés sur ${total}.`,
  syncFailed: 'Mise à jour impossible. Les documents enregistrés restent disponibles.',
  syncOffline: (n) => `Hors ligne : ${n} documents enregistrés sur l'appareil.`,
  receiptNetwork: 'Réseau',
  receiptCompute: 'Calcul',
  receiptEnergy: 'Énergie',
  receiptRatio: (x) => `≈ ${x} fois moins d'énergie qu'une requête à une IA dans le cloud.`,
  receiptDetails: 'Voir le bilan',
  savingsOpen: 'Ce que Dalil a économisé',
  savingsTitle: 'Ce que Dalil a économisé',
  savingsSince: (d) => `Sur cet appareil, depuis le ${d}`,
  savingsEmpty: 'Posez une première question pour remplir le ticket.',
  rowQuestions: 'Questions répondues',
  rowSentForAnswers: 'Envoyé sur Internet pour répondre',
  rowDeviceEnergy: 'Énergie utilisée par Dalil',
  rowCloudEnergy: 'Mêmes questions à une IA cloud',
  rowSyncs: 'Vérifications de mises à jour',
  rowDownloaded: 'Documents téléchargés',
  rowAvoided: 'Téléchargements évités',
  rowStored: 'Stocké sur cet appareil',
  totalSaved: 'Énergie économisée',
  phoneEquivalent: (x) => `soit ≈ ${x} d'une charge de téléphone`,
  motto: 'Faire mieux avec moins.',
  howTitle: "Comment c'est calculé",
  howBody:
    "Ce sont des estimations. Dalil mesure le temps de calcul et les octets échangés ; l'énergie vient des références ci-dessous.",
  refs: {
    cloudPromptWh: 'Requête IA cloud : médiane Gemini, Google (2025)',
    mobileWhPerMB: 'Données mobiles : moyenne mondiale 2023, GSMA Intelligence',
    phoneCpuWatts: 'Hypothèse : processeur de téléphone en activité',
    phoneBatteryWh: 'Hypothèse : batterie de 4 000 mAh à 3,85 V',
  },
  close: 'Fermer',
  displayOpen: 'Réglages',
  displayTitle: 'Réglages',
  textSizeLabel: 'Taille du texte',
  textSizes: { normal: 'Normale', large: 'Grande', xlarge: 'Très grande' },
  contrastLabel: 'Contraste',
  contrastOptions: { system: "Comme l'appareil", standard: 'Standard', high: 'Élevé' },
  displayNote: 'Vos choix restent sur cet appareil.',
  shortcutHint: 'Au clavier, la touche « / » place le curseur dans la question.',
  announceAnswer: (title) => `Réponse trouvée : ${title}. Correspondance forte.`,
  announcePartial: (title) => `Réponse proche : ${title}. À vérifier.`,
  announceUnknown: 'Pas de réponse fiable. Des sujets proches sont proposés.',
};

const en: Strings = {
  langName: 'English',
  langShort: 'EN',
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
  constellation: (lit, total, answers) =>
    lit === 0
      ? 'Each question lights a star in your sky.'
      : lit < total
        ? `${lit} of ${total} star${lit > 1 ? 's' : ''} lit. Each question lights one more.`
        : `Your sky is complete: ${answers} questions asked, all handled on this device.`,
  topicsLabel: 'Available topics',
  askLabel: 'Your question',
  askPlaceholder: 'E.g. how do I create a strong password?',
  askButton: 'Ask',
  searching: 'Searching…',
  youAsked: 'Your question',
  matchStrong: 'Strong match',
  matchPartial: 'Partial match',
  partialNote: 'Closest answer found. Check that it matches your question.',
  otherRoomNote: 'Not in this room: here is what another room of the museum says.',
  understood: 'Understood as Hassaniya',
  alsoInDoc: 'Also in this document',
  unknownTitle: 'I did not find a reliable answer in my documents.',
  unknownBody: 'Try other words, or pick a related topic:',
  unknownNoTopics: 'Try other words.',
  sourceLabel: 'Source',
  seeAlso: 'See also',
  examplesLabel: 'Try asking',
  badgeUnknown: 'No reliable answer',
  trustQuoted: 'Quoted from the document, not generated.',
  privacyHint: 'Your questions stay on this device.',
  openSource: 'Open the source',
  listen: 'Listen',
  listenStop: 'Stop',
  listenLabel: (title) => `Listen to the answer: ${title}`,
  listenStopLabel: (title) => `Stop reading: ${title}`,
  share: 'Share',
  measures: {
    tab: 'Measurements',
    savingsTab: 'Savings',
    title: 'Live measurements',
    intro: 'Measured just now in this browser, on this device. Nothing is estimated.',
    speed: 'Speed',
    weight: 'Weight',
    network: 'Network',
    device: 'This device',
    ready: 'Ready after',
    index: 'Search index built in',
    answerMedian: (n) => `Median answer (${n} questions)`,
    answerP95: 'Answer, 95th percentile',
    noAnswers: 'No question yet.',
    runTest: (n) => `Run the test (${n} searches)`,
    running: 'Test running…',
    testTotal: (n) => `Test: ${n} searches in`,
    testMedian: 'Test: median search',
    testP95: 'Test: 95th percentile',
    code: 'App code',
    compressed: (size) => `${size} compressed`,
    codeNow: 'Code received over the network this load',
    fromDevice: '0 bytes (already on the device)',
    docs: (n) => `Documents (${n})`,
    storage: 'Storage used on the device',
    heap: 'JavaScript memory',
    requests: 'Network requests while answering',
    received: 'Documents received since opening',
    cpu: 'Processor',
    cores: (n) => `${n} cores`,
    ram: 'Memory',
    ramValue: (n) => `≈ ${n} GB`,
    connection: 'Connection',
    saveData: 'data saver',
    offline: 'offline',
    unavailable: 'not available',
    copy: 'Copy the report (JSON)',
    copied: 'Report copied.',
    copyFailed: 'Could not copy.',
  },
  charCount: (n, max) => `${formatCount(n, 'en')}/${formatCount(max, 'en')} characters`,
  shareLabel: (title) => `Share the answer: ${title}`,
  shareTitle: 'Share this answer',
  shareIntro: 'Send it to someone. SMS works even without mobile data.',
  sharePreview: 'Message preview',
  shareCost: (sms, chars) => `Costs ${sms} SMS (${chars} characters)`,
  shareSimplified: (now, before) => `Accents simplified to save money: ${now} SMS instead of ${before}.`,
  shareShortened: (max) => `Answer shortened to fit in ${max} SMS at most.`,
  shareSms: 'Send by SMS',
  shareWhatsapp: 'WhatsApp',
  shareCopy: 'Copy text',
  shareCopied: 'Text copied.',
  shareCopyFailed: 'Could not copy: select the text in the preview.',
  shareMore: 'Other apps',
  syncChecking: 'Checking for updates…',
  syncFirst: (n, size) => `${n} documents saved for offline use (${size}).`,
  syncUpToDate: (n) => `Documents up to date (${n}).`,
  syncUpdated: (n, dl, total) =>
    `${n} ${n > 1 ? 'documents' : 'document'} updated: ${dl} downloaded out of ${total}.`,
  syncFailed: 'Update failed. Saved documents are still available.',
  syncOffline: (n) => `Offline: ${n} documents saved on this device.`,
  receiptNetwork: 'Network',
  receiptCompute: 'Compute',
  receiptEnergy: 'Energy',
  receiptRatio: (x) => `≈ ${x} times less energy than a cloud AI request.`,
  receiptDetails: 'See the totals',
  savingsOpen: 'What Dalil saved',
  savingsTitle: 'What Dalil saved',
  savingsSince: (d) => `On this device, since ${d}`,
  savingsEmpty: 'Ask a first question to fill the receipt.',
  rowQuestions: 'Questions answered',
  rowSentForAnswers: 'Sent over the internet to answer',
  rowDeviceEnergy: 'Energy used by Dalil',
  rowCloudEnergy: 'Same questions to a cloud AI',
  rowSyncs: 'Update checks',
  rowDownloaded: 'Documents downloaded',
  rowAvoided: 'Downloads avoided',
  rowStored: 'Stored on this device',
  totalSaved: 'Energy saved',
  phoneEquivalent: (x) => `about ${x} of a phone charge`,
  motto: 'Doing more with less.',
  howTitle: 'How it is calculated',
  howBody:
    'These are estimates. Dalil measures compute time and bytes exchanged; energy comes from the references below.',
  refs: {
    cloudPromptWh: 'Cloud AI request: median Gemini prompt, Google (2025)',
    mobileWhPerMB: 'Mobile data: 2023 global average, GSMA Intelligence',
    phoneCpuWatts: 'Assumption: phone processor while busy',
    phoneBatteryWh: 'Assumption: 4,000 mAh battery at 3.85 V',
  },
  close: 'Close',
  displayOpen: 'Settings',
  displayTitle: 'Settings',
  textSizeLabel: 'Text size',
  textSizes: { normal: 'Normal', large: 'Large', xlarge: 'Extra large' },
  contrastLabel: 'Contrast',
  contrastOptions: { system: 'Like the device', standard: 'Standard', high: 'High' },
  displayNote: 'Your choices stay on this device.',
  shortcutHint: 'On a keyboard, the "/" key moves the cursor to the question.',
  announceAnswer: (title) => `Answer found: ${title}. Strong match.`,
  announcePartial: (title) => `Close answer: ${title}. Please check it.`,
  announceUnknown: 'No reliable answer. Related topics are suggested.',
};

const ar: Strings = {
  langName: 'العربية',
  langShort: 'عربي',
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
  constellation: (lit, total, answers) =>
    lit === 0
      ? 'كل سؤال يضيء نجمة في سمائك.'
      : lit < total
        ? `النجوم المضاءة: ${lit} من ${total}. كل سؤال يضيء نجمة جديدة.`
        : `اكتملت سماؤك: عدد الأسئلة ${answers}، وكلها عولجت على هذا الجهاز.`,
  topicsLabel: 'المواضيع المتاحة',
  askLabel: 'سؤالك',
  askPlaceholder: 'مثال: كيف أنشئ كلمة سر قوية؟',
  askButton: 'اسأل',
  searching: 'جارٍ البحث…',
  youAsked: 'سؤالك',
  matchStrong: 'تطابق قوي',
  matchPartial: 'تطابق جزئي',
  partialNote: 'هذه أقرب إجابة وجدتها. تأكد أنها تجيب عن سؤالك.',
  otherRoomNote: 'ليست في هذه القاعة: هذا ما تقوله قاعة أخرى في المتحف.',
  understood: 'فُهم بالحسانية',
  alsoInDoc: 'أيضاً في هذه الوثيقة',
  unknownTitle: 'لم أجد إجابة موثوقة في وثائقي.',
  unknownBody: 'جرّب كلمات أخرى، أو اختر موضوعاً قريباً:',
  unknownNoTopics: 'جرّب كلمات أخرى.',
  sourceLabel: 'المصدر',
  seeAlso: 'انظر أيضاً',
  examplesLabel: 'جرّب مثلاً',
  badgeUnknown: 'لا توجد إجابة موثوقة',
  trustQuoted: 'نص مقتبس من الوثيقة، وليس مولَّداً.',
  privacyHint: 'أسئلتك تبقى على هذا الجهاز.',
  openSource: 'فتح المصدر',
  listen: 'استمع',
  listenStop: 'إيقاف',
  listenLabel: (title) => `استمع إلى الإجابة: ${title}`,
  listenStopLabel: (title) => `إيقاف القراءة: ${title}`,
  share: 'مشاركة',
  measures: {
    tab: 'القياسات',
    savingsTab: 'التوفير',
    title: 'قياسات مباشرة',
    intro: 'قيست الآن في هذا المتصفح وعلى هذا الجهاز. لا شيء تقديري.',
    speed: 'السرعة',
    weight: 'الحجم',
    network: 'الشبكة',
    device: 'هذا الجهاز',
    ready: 'جاهز بعد',
    index: 'بُني فهرس البحث في',
    answerMedian: (n) => `الإجابة الوسيطة (عدد الأسئلة: ${n})`,
    answerP95: 'الإجابة، المئين 95',
    noAnswers: 'لا توجد أسئلة بعد.',
    runTest: (n) => `تشغيل الاختبار (عدد عمليات البحث: ${n})`,
    running: 'الاختبار جارٍ…',
    testTotal: (n) => `الاختبار: مدة ${n} عملية بحث`,
    testMedian: 'الاختبار: البحث الوسيط',
    testP95: 'الاختبار: المئين 95',
    code: 'شيفرة التطبيق',
    compressed: (size) => `${size} مضغوطة`,
    codeNow: 'الشيفرة المستلمة عبر الشبكة في هذا التحميل',
    fromDevice: '0 بايت (موجودة على الجهاز)',
    docs: (n) => `الوثائق (${n})`,
    storage: 'التخزين المستخدم على الجهاز',
    heap: 'ذاكرة JavaScript',
    requests: 'طلبات الشبكة أثناء الإجابات',
    received: 'الوثائق المستلمة منذ الفتح',
    cpu: 'المعالج',
    cores: (n) => `عدد الأنوية: ${n}`,
    ram: 'الذاكرة',
    ramValue: (n) => `≈ ${n} غيغابايت`,
    connection: 'الاتصال',
    saveData: 'توفير البيانات',
    offline: 'دون اتصال',
    unavailable: 'غير متاح',
    copy: 'نسخ التقرير (JSON)',
    copied: 'تم نسخ التقرير.',
    copyFailed: 'تعذّر النسخ.',
  },
  charCount: (n, max) => `${formatCount(n, 'ar')}/${formatCount(max, 'ar')} حرفاً`,
  shareLabel: (title) => `مشاركة الإجابة: ${title}`,
  shareTitle: 'مشاركة هذه الإجابة',
  shareIntro: 'أرسلها إلى أحد معارفك. الرسالة القصيرة تصل حتى بدون باقة إنترنت.',
  sharePreview: 'معاينة الرسالة',
  shareCost: (sms, chars) => `عدد الرسائل القصيرة: ${sms} (${chars} حرفاً)`,
  shareSimplified: (now, before) => `بُسّطت الحروف للتوفير: ${now} رسائل قصيرة بدل ${before}.`,
  shareShortened: (max) => `اختُصرت الإجابة لتتسع في ${max} رسائل قصيرة على الأكثر.`,
  shareSms: 'إرسال عبر SMS',
  shareWhatsapp: 'واتساب',
  shareCopy: 'نسخ النص',
  shareCopied: 'تم نسخ النص.',
  shareCopyFailed: 'تعذّر النسخ: حدِّد النص في المعاينة.',
  shareMore: 'تطبيقات أخرى',
  syncChecking: 'جارٍ البحث عن تحديثات…',
  syncFirst: (n, size) => `حُفظت ${n} وثيقة للاستعمال بدون إنترنت (${size}).`,
  syncUpToDate: (n) => `الوثائق محدّثة (${n}).`,
  syncUpdated: (n, dl, total) => `حُدّثت ${n} وثيقة: نُزّل ${dl} من أصل ${total}.`,
  syncFailed: 'تعذّر التحديث. الوثائق المحفوظة ما زالت متاحة.',
  syncOffline: (n) => `غير متصل: ${n} وثيقة محفوظة على الجهاز.`,
  receiptNetwork: 'الشبكة',
  receiptCompute: 'المعالجة',
  receiptEnergy: 'الطاقة',
  receiptRatio: (x) => `طاقة أقل بنحو ${x} مرة من طلب إلى ذكاء اصطناعي سحابي.`,
  receiptDetails: 'عرض الحصيلة',
  savingsOpen: 'ما وفّره دليل',
  savingsTitle: 'ما وفّره دليل',
  savingsSince: (d) => `على هذا الجهاز، منذ ${d}`,
  savingsEmpty: 'اطرح سؤالك الأول لملء الإيصال.',
  rowQuestions: 'أسئلة تمت الإجابة عنها',
  rowSentForAnswers: 'ما أُرسل عبر الإنترنت للإجابة',
  rowDeviceEnergy: 'الطاقة التي استهلكها دليل',
  rowCloudEnergy: 'نفس الأسئلة لذكاء اصطناعي سحابي',
  rowSyncs: 'عمليات التحقق من التحديثات',
  rowDownloaded: 'الوثائق المنزّلة',
  rowAvoided: 'تنزيلات تم تجنّبها',
  rowStored: 'المحفوظ على هذا الجهاز',
  totalSaved: 'الطاقة الموفَّرة',
  phoneEquivalent: (x) => `أي نحو ${x} من شحنة هاتف`,
  motto: 'أفضل بموارد أقل.',
  howTitle: 'طريقة الحساب',
  howBody: 'هذه تقديرات. يقيس دليل وقت المعالجة والبايتات المتبادلة، وتأتي أرقام الطاقة من المراجع أدناه.',
  refs: {
    cloudPromptWh: 'طلب ذكاء اصطناعي سحابي: الوسيط لـ Gemini، غوغل (2025)',
    mobileWhPerMB: 'بيانات الهاتف: المتوسط العالمي 2023، GSMA Intelligence',
    phoneCpuWatts: 'افتراض: معالج الهاتف أثناء العمل',
    phoneBatteryWh: 'افتراض: بطارية 4000 ملي أمبير ساعة بجهد 3.85 فولت',
  },
  close: 'إغلاق',
  displayOpen: 'الإعدادات',
  displayTitle: 'الإعدادات',
  textSizeLabel: 'حجم النص',
  textSizes: { normal: 'عادي', large: 'كبير', xlarge: 'كبير جداً' },
  contrastLabel: 'التباين',
  contrastOptions: { system: 'مثل الجهاز', standard: 'عادي', high: 'مرتفع' },
  displayNote: 'اختياراتك تبقى على هذا الجهاز.',
  shortcutHint: 'من لوحة المفاتيح، يضع مفتاح "/" المؤشر في خانة السؤال.',
  announceAnswer: (title) => `وُجدت إجابة: ${title}. تطابق قوي.`,
  announcePartial: (title) => `إجابة قريبة: ${title}. يُرجى التحقق.`,
  announceUnknown: 'لا توجد إجابة موثوقة. تم اقتراح مواضيع قريبة.',
};

export const STRINGS: Record<Lang, Strings> = { fr, en, ar };

export const dirOf = (lang: Lang): 'rtl' | 'ltr' => (lang === 'ar' ? 'rtl' : 'ltr');

/** Explicit choice, else the browser's language, else French. */
export function detectLang(...hints: (string | null | undefined)[]): Lang {
  // Hints first (element, then host page), then the browser; "fr-FR" counts as "fr".
  for (const tag of [...hints, ...(navigator.languages ?? [navigator.language])]) {
    if (!tag) continue;
    const base = tag.slice(0, 2).toLowerCase();
    if (isLang(base)) return base;
  }
  return 'fr';
}

/** Locale for numbers: Arabic keeps Western digits, as commonly used in Mauritania. */
export const numberLocale = (lang: Lang): string => (lang === 'ar' ? 'ar-u-nu-latn' : lang);

const num = (lang: Lang, value: number, options: Intl.NumberFormatOptions): string =>
  new Intl.NumberFormat(numberLocale(lang), options).format(value);

/** Byte count as a localized kilobyte size, e.g. "4,2 ko" / "4.2 kB". */
export function formatSize(bytes: number, lang: Lang): string {
  return num(lang, bytes / 1000, { style: 'unit', unit: 'kilobyte', maximumFractionDigits: 1 });
}

/** Small counts in bytes, larger ones in kilobytes. */
export function formatBytes(bytes: number, lang: Lang): string {
  if (bytes < 1000) return num(lang, bytes, { style: 'unit', unit: 'byte', unitDisplay: 'long' });
  if (bytes < 1e6) return formatSize(bytes, lang);
  return num(lang, bytes / 1e6, { style: 'unit', unit: 'megabyte', maximumFractionDigits: 1 });
}

export const formatMs = (ms: number, lang: Lang): string =>
  num(lang, ms, { style: 'unit', unit: 'millisecond', maximumFractionDigits: 1 });

/** Energy with a readable prefix: µWh, mWh or Wh, two significant digits. */
export function formatEnergy(wh: number, lang: Lang): string {
  const [value, unit] = wh === 0 ? [0, 'Wh'] : wh < 1e-3 ? [wh * 1e6, 'µWh'] : wh < 1 ? [wh * 1e3, 'mWh'] : [wh, 'Wh'];
  return `${num(lang, value, { maximumSignificantDigits: 2 })}\u00A0${unit}`;
}

export const formatTimes = (ratio: number, lang: Lang): string =>
  num(lang, ratio, { maximumSignificantDigits: 2 });

export const formatShare = (share: number, lang: Lang): string =>
  num(lang, share, { style: 'percent', maximumSignificantDigits: 2 });

export const formatCount = (n: number, lang: Lang): string => num(lang, n, {});

export const formatDate = (iso: string, lang: Lang): string =>
  new Intl.DateTimeFormat(numberLocale(lang), { dateStyle: 'long' }).format(new Date(iso));
