/** Reads the content folder: shared by the knowledge build and the evaluation. */
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDoc } from '../src/domain/markdown-doc.ts';
import { assertRooms, parseRooms } from '../src/domain/museum.ts';
import type { KnowledgeDoc, Room, Vocabularies, VocabularyEntry } from '../src/domain/types.ts';
import { parseVocabulary } from '../src/domain/vocabulary.ts';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export async function loadDocs(): Promise<KnowledgeDoc[]> {
  const docsDir = join(root, 'content', 'docs');
  const files = (await readdir(docsDir)).filter((f) => f.endsWith('.md')).sort();
  if (!files.length) throw new Error(`no .md files in ${docsDir}`);
  const docs = await Promise.all(files.map(async (file) => parseDoc(await readFile(join(docsDir, file), 'utf8'), file)));
  assertRooms(docs, await loadRooms());
  return docs;
}

/** The museum rooms (required: every document belongs to one). */
export async function loadRooms(): Promise<Room[]> {
  const path = 'content/rooms.json';
  return parseRooms(JSON.parse(await readFile(join(root, path), 'utf8')), path);
}

/** An optional vocabulary file; a missing file is an empty list, a malformed one an error. */
async function vocabulary(path: string): Promise<VocabularyEntry[]> {
  return readFile(join(root, path), 'utf8').then(
    (text) => parseVocabulary(JSON.parse(text), path),
    (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return [];
      throw error;
    },
  );
}

export async function loadVocabularies(): Promise<Required<Vocabularies>> {
  return {
    dialect: await vocabulary('content/dialects/hassaniya.json'),
    synonyms: await vocabulary('content/synonyms.json'),
  };
}
