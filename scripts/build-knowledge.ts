/**
 * Build the published content:
 *   content/docs/*.md, content/rooms.json, content/synonyms.json, content/dialects/hassaniya.json
 *     → public/knowledge/manifest.json
 *     + public/knowledge/docs/<id>.<hash>.json (one per document)
 * Runs with plain Node (native TypeScript type stripping).
 */
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildRelease } from '../src/domain/markdown-doc.ts';
import { loadDocs, loadRooms, loadVocabularies, root } from './content.ts';

// Generated output only (git-ignored); rebuilt from content/ every time.
const outDir = join(root, 'public', 'knowledge');

async function main(): Promise<void> {
  const docs = await loadDocs();
  const vocabularies = await loadVocabularies();
  const rooms = await loadRooms();
  const release = buildRelease(docs, new Date(), vocabularies, rooms);

  await rm(outDir, { recursive: true, force: true });
  await mkdir(join(outDir, 'docs'), { recursive: true });
  for (const file of release.files) await writeFile(join(outDir, file.file), file.json);
  const manifestJson = JSON.stringify(release.manifest);
  await writeFile(join(outDir, 'manifest.json'), manifestJson);

  const kb = (n: number) => (n / 1024).toFixed(1);
  const docBytes = release.manifest.docs.reduce((s, d) => s + d.bytes, 0);
  console.log(
    `knowledge ${release.manifest.version}: ${docs.length} docs, ` +
      `${kb(docBytes)} KB of documents + ${kb(Buffer.byteLength(manifestJson))} KB manifest, ` +
      `${rooms.length} rooms, ${vocabularies.synonyms.length} synonyms, ${vocabularies.dialect.length} Hassaniya entries`,
  );
}

main().catch((error: unknown) => {
  console.error(`knowledge build failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
