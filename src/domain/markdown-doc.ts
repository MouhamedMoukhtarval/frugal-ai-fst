import { exhibitError, isExhibitKind } from './museum.ts';
import {
  isLang,
  type Chunk,
  type Vocabularies,
  type DocBundle,
  type ExampleQuestion,
  type KnowledgeDoc,
  type KnowledgeManifest,
  type KnowledgePack,
  type ManifestEntry,
  type Room,
} from './types.ts';

/** Max characters per chunk before a section is split at a paragraph boundary. */
export const MAX_CHUNK_CHARS = 700;

export class DocFormatError extends Error {}

/**
 * Parse a Markdown document with a small front matter block:
 *
 * ---
 * id: unique-id
 * title: Title shown to users
 * lang: fr | ar | en
 * source: Citation shown with answers
 * url: https://... (optional)
 * tags: comma, separated (optional)
 * question: Example question this document answers (optional, shown as a suggestion)
 * room: museum room id (content/rooms.json)
 * kind: real | imagined | guide (see museum.ts)
 * year: 2006–2046 (required for real and imagined exhibits)
 * ---
 * Body in Markdown (## headings split sections).
 */
export function parseDoc(raw: string, fileName: string): KnowledgeDoc {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw.replace(/^\uFEFF/, ''));
  if (!match) throw new DocFormatError(`${fileName}: missing front matter block (--- ... ---)`);
  const [, head, body] = match;

  const meta: Record<string, string> = {};
  for (const line of head.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const sep = line.indexOf(':');
    if (sep === -1) throw new DocFormatError(`${fileName}: invalid front matter line "${line}"`);
    meta[line.slice(0, sep).trim()] = line.slice(sep + 1).trim();
  }

  for (const key of ['id', 'title', 'lang', 'source', 'room', 'kind']) {
    if (!meta[key]) throw new DocFormatError(`${fileName}: missing required field "${key}"`);
  }
  if (!/^[a-z0-9-]+$/.test(meta.id)) {
    throw new DocFormatError(`${fileName}: id must use a-z, 0-9 and "-" only`);
  }
  if (!isLang(meta.lang)) throw new DocFormatError(`${fileName}: lang must be fr, ar or en`);
  if (!body.trim()) throw new DocFormatError(`${fileName}: empty body`);
  if (!/^[a-z0-9-]+$/.test(meta.room)) throw new DocFormatError(`${fileName}: room must use a-z, 0-9 and "-" only`);
  if (!isExhibitKind(meta.kind)) throw new DocFormatError(`${fileName}: kind must be real, imagined or guide`);
  const year = meta.year === undefined ? undefined : /^\d{4}$/.test(meta.year) ? Number(meta.year) : NaN;
  const museumError = exhibitError(meta.kind, year, meta.url);
  if (museumError) throw new DocFormatError(`${fileName}: ${museumError}`);

  const tags = (meta.tags ?? '')
    .replace(/^\[|\]$/g, '')
    .split(/[,،]/) // Latin or Arabic comma
    .map((t) => t.trim())
    .filter(Boolean);

  return {
    id: meta.id,
    title: meta.title,
    lang: meta.lang,
    source: meta.source,
    ...(meta.url ? { url: meta.url } : {}),
    ...(meta.question ? { question: meta.question } : {}),
    tags,
    body: body.trim(),
    room: meta.room,
    kind: meta.kind,
    ...(year !== undefined ? { year } : {}),
  };
}

/** Strip inline Markdown that we do not render (links, emphasis, code ticks). */
function plainInline(text: string): string {
  return text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(\*|_)(.+?)\1/g, '$2')
    .replace(/`([^`]*)`/g, '$1');
}

function normalizeBlock(block: string): string {
  return block
    .split(/\r?\n/)
    .map((line) => plainInline(line.trim().replace(/^[*+]\s+/, '- ')))
    .filter(Boolean)
    .join('\n');
}

/** Split a document into passages: one per `##` section, split further if too long. */
export function chunkDoc(doc: KnowledgeDoc): Chunk[] {
  const sections: { heading: string; blocks: string[] }[] = [{ heading: '', blocks: [] }];
  for (const block of doc.body.split(/\r?\n\s*\r?\n/)) {
    const lines = block.trim().split(/\r?\n/);
    const headingMatch = /^#{1,6}\s+(.*)$/.exec(lines[0] ?? '');
    if (headingMatch) {
      sections.push({ heading: plainInline(headingMatch[1].trim()), blocks: [] });
      lines.shift();
    }
    const text = normalizeBlock(lines.join('\n'));
    if (text) sections[sections.length - 1].blocks.push(text);
  }

  const chunks: Chunk[] = [];
  for (const section of sections) {
    let current: string[] = [];
    const flush = () => {
      if (!current.length) return;
      chunks.push({
        id: `${doc.id}#${chunks.length}`,
        docId: doc.id,
        title: doc.title,
        heading: section.heading,
        lang: doc.lang,
        source: doc.source,
        ...(doc.url ? { url: doc.url } : {}),
        tags: doc.tags,
        text: current.join('\n\n'),
        room: doc.room,
        kind: doc.kind,
        ...(doc.year !== undefined ? { year: doc.year } : {}),
      });
      current = [];
    };
    for (const block of section.blocks) {
      const size = current.join('\n\n').length;
      if (current.length && size + block.length > MAX_CHUNK_CHARS) flush();
      current.push(block);
    }
    flush();
  }
  return chunks;
}

/** Small, dependency-free FNV-1a hash, used as the pack version. */
function fnv1a(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function assertUniqueIds(docs: KnowledgeDoc[]): void {
  const seen = new Set<string>();
  for (const doc of docs) {
    if (seen.has(doc.id)) throw new DocFormatError(`duplicate document id "${doc.id}"`);
    seen.add(doc.id);
  }
}

const examplesOf = (docs: KnowledgeDoc[]): ExampleQuestion[] =>
  docs.flatMap((doc) => (doc.question ? [{ docId: doc.id, lang: doc.lang, question: doc.question }] : []));

export interface ReleaseFile {
  /** Path relative to the manifest. */
  file: string;
  json: string;
}

/**
 * Published form of the content: a small manifest plus one file per
 * document, named by its fingerprint so clients fetch only what changed.
 */
export function buildRelease(
  docs: KnowledgeDoc[],
  now = new Date(),
  { dialect = [], synonyms = [] }: Vocabularies = {},
  rooms: Room[] = [],
): { manifest: KnowledgeManifest; files: ReleaseFile[] } {
  assertUniqueIds(docs);
  const encoder = new TextEncoder();
  const files: ReleaseFile[] = [];
  const entries: ManifestEntry[] = docs.map((doc) => {
    const chunks = chunkDoc(doc);
    const hash = fnv1a(JSON.stringify(chunks));
    const bundle: DocBundle = { id: doc.id, hash, chunks };
    const json = JSON.stringify(bundle);
    const file = `docs/${doc.id}.${hash}.json`;
    files.push({ file, json });
    return { id: doc.id, lang: doc.lang, title: doc.title, hash, bytes: encoder.encode(json).length, file };
  });
  const examples = examplesOf(docs);
  return {
    manifest: {
      // The vocabulary is part of the version: editing it reaches phones like a content update.
      version: fnv1a(JSON.stringify({ hashes: entries.map((e) => `${e.id}:${e.hash}`), examples, dialect, synonyms, rooms })),
      generatedAt: now.toISOString(),
      docs: entries,
      examples,
      dialect,
      synonyms,
      rooms,
    },
    files,
  };
}

/** Everything in one object (used by tests and tools; the app syncs a release). */
export function buildPack(docs: KnowledgeDoc[], now = new Date()): KnowledgePack {
  assertUniqueIds(docs);
  const chunks = docs.flatMap(chunkDoc);
  const examples = examplesOf(docs);
  return {
    version: fnv1a(JSON.stringify({ chunks, examples })),
    generatedAt: now.toISOString(),
    docCount: docs.length,
    chunks,
    examples,
  };
}
