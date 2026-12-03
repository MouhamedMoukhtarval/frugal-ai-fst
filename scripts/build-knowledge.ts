/**
 * Build the published content:
 *   content/docs/*.md → public/knowledge/manifest.json
 *                     + public/knowledge/docs/<id>.<hash>.json (one per document)
 * Runs with plain Node (native TypeScript type stripping).
 */
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDialect } from '../src/domain/dialect.ts';
import { buildRelease, parseDoc } from '../src/domain/markdown-doc.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const docsDir = join(root, 'content', 'docs');
// Optional Hassaniya vocabulary, written by native speakers.
const dialectFile = join(root, 'content', 'dialects', 'hassaniya.json');
// Generated output only (git-ignored); rebuilt from content/docs every time.
const outDir = join(root, 'public', 'knowledge');

async function main(): Promise<void> {
  const files = (await readdir(docsDir)).filter((f) => f.endsWith('.md')).sort();
  if (!files.length) throw new Error(`no .md files in ${docsDir}`);

  const docs = await Promise.all(
    files.map(async (file) => parseDoc(await readFile(join(docsDir, file), 'utf8'), file)),
  );
  const dialect = await readFile(dialectFile, 'utf8').then(
    (text) => parseDialect(JSON.parse(text), 'content/dialects/hassaniya.json'),
    (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return [];
      throw error;
    },
  );
  const release = buildRelease(docs, new Date(), dialect);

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
      `${dialect.length} Hassaniya entries`,
  );
}

main().catch((error: unknown) => {
  console.error(`knowledge build failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
