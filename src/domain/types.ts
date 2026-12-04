export const LANGS = ['fr', 'ar', 'en'] as const;
export type Lang = (typeof LANGS)[number];

export function isLang(value: unknown): value is Lang {
  return typeof value === 'string' && (LANGS as readonly string[]).includes(value);
}

/** What a document is in the museum (see museum.ts). */
export type ExhibitKind = 'real' | 'imagined' | 'guide';

/** A museum room (content/rooms.json). */
export interface Room {
  id: string;
  title: Record<Lang, string>;
  order: number;
}

/** One authored document (content/docs/*.md). */
export interface KnowledgeDoc {
  id: string;
  title: string;
  lang: Lang;
  /** Human-readable citation, always shown with an answer. */
  source: string;
  /** Optional link to the original source. */
  url?: string;
  /** Example question this document answers, offered as a suggestion. */
  question?: string;
  tags: string[];
  body: string;
  /** Museum room id (content/rooms.json). */
  room: string;
  kind: ExhibitKind;
  /** Year of the exhibit, 2006–2046; required for real and imagined exhibits. */
  year?: number;
}

/** A suggested question shown before the user types anything. */
export interface ExampleQuestion {
  docId: string;
  lang: Lang;
  question: string;
}

/** A searchable passage of a document. */
export interface Chunk {
  /** `${docId}#${index}` */
  id: string;
  docId: string;
  title: string;
  /** Section heading inside the document ('' for the intro). */
  heading: string;
  lang: Lang;
  source: string;
  url?: string;
  tags: string[];
  /** Plain text; paragraphs separated by a blank line, list items start with "- ". */
  text: string;
  /** Museum fields; absent in content stored before the museum (treated as guide). */
  room?: string;
  kind?: ExhibitKind;
  year?: number;
}

/** A word or phrase people use (Hassaniya, abbreviation, synonym) and the words the documents use. */
export interface VocabularyEntry {
  term: string;
  means: string[];
}

/** The two vocabularies shipped with the content. */
export interface Vocabularies {
  /** Hassaniya: shown to the user when recognized. */
  dialect?: VocabularyEntry[];
  /** Abbreviations, loanwords, synonyms, cross-language words: applied silently. */
  synonyms?: VocabularyEntry[];
}

/** What the build script produces and the app loads. */
export interface KnowledgePack {
  version: string;
  generatedAt: string;
  docCount: number;
  chunks: Chunk[];
  examples: ExampleQuestion[];
  /** Hassaniya vocabulary; absent in content published before it existed. */
  dialect?: VocabularyEntry[];
  synonyms?: VocabularyEntry[];
}

/** One downloadable document file listed in the manifest. */
export interface ManifestEntry {
  id: string;
  lang: Lang;
  title: string;
  /** Content fingerprint: changes whenever the document's passages change. */
  hash: string;
  /** Size of the document file in bytes. */
  bytes: number;
  /** Path relative to the manifest, e.g. "docs/<id>.<hash>.json". */
  file: string;
}

/** Small index of the published content, checked on every sync. */
export interface KnowledgeManifest {
  version: string;
  generatedAt: string;
  docs: ManifestEntry[];
  examples: ExampleQuestion[];
  dialect?: VocabularyEntry[];
  synonyms?: VocabularyEntry[];
  /** Museum rooms, for the host app (not stored on the device yet). */
  rooms?: Room[];
}

/** The content of one document file. */
export interface DocBundle {
  id: string;
  hash: string;
  chunks: Chunk[];
}

/** What the device keeps between visits. */
export interface StoredKnowledge {
  version: string;
  /** Document ids in manifest order. */
  order: string[];
  examples: ExampleQuestion[];
  dialect?: VocabularyEntry[];
  synonyms?: VocabularyEntry[];
  syncedAt: string;
  docs: DocBundle[];
}

/** A retriever's candidate passage. `confidence` is in [0, 1]. */
export interface RetrievalHit {
  chunk: Chunk;
  score: number;
  confidence: number;
  /**
   * Like confidence, counting only words found in the section's own heading
   * and text (not the document title and tags every section shares). Picks
   * the right section inside a document. Defaults to confidence.
   */
  sectionConfidence?: number;
}

export type AnswerKind = 'answer' | 'partial' | 'unknown';

export interface Answer {
  kind: AnswerKind;
  /** Passage shown as the answer (null when kind is 'unknown'). */
  best: Chunk | null;
  /** Other documents: "see also" for answers, suggestions for unknown. */
  related: Chunk[];
  confidence: number;
  elapsedMs: number;
  /** Other strong sections of the same document, shown after `best` (document order). */
  more?: Chunk[];
  /** Dialect words recognized in the question, shown with the answer. */
  understood?: { term: string; means: string[] }[];
  /**
   * The visitor is in a room (`room` attribute) but the answer comes from
   * another one: its room id, so the host can show the way.
   */
  otherRoom?: string;
}
