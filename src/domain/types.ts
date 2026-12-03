export const LANGS = ['fr', 'ar', 'en'] as const;
export type Lang = (typeof LANGS)[number];

export function isLang(value: unknown): value is Lang {
  return typeof value === 'string' && (LANGS as readonly string[]).includes(value);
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
}

/** A dialect word or phrase (e.g. Hassaniya) and the standard words it means. */
export interface DialectEntry {
  term: string;
  means: string[];
}

/** What the build script produces and the app loads. */
export interface KnowledgePack {
  version: string;
  generatedAt: string;
  docCount: number;
  chunks: Chunk[];
  examples: ExampleQuestion[];
  /** Hassaniya vocabulary; absent in content published before it existed. */
  dialect?: DialectEntry[];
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
  dialect?: DialectEntry[];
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
  dialect?: DialectEntry[];
  syncedAt: string;
  docs: DocBundle[];
}

/** A retriever's candidate passage. `confidence` is in [0, 1]. */
export interface RetrievalHit {
  chunk: Chunk;
  score: number;
  confidence: number;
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
  /** Dialect words recognized in the question, shown with the answer. */
  understood?: { term: string; means: string[] }[];
}
