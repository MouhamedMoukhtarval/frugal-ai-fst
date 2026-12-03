/**
 * Build the knowledge pack: content/docs/*.md → public/knowledge/pack.json.
 * Runs with plain Node (native TypeScript type stripping).
 */
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPack, parseDoc } from '../src/domain/markdown-doc.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const docsDir = join(root, 'content', 'docs');
const outFile = join(root, 'public', 'knowledge', 'pack.json');

async function main(): Promise<void> {
  const files = (await readdir(docsDir)).filter((f) => f.endsWith('.md')).sort();
  if (!files.length) throw new Error(`no .md files in ${docsDir}`);

  const docs = await Promise.all(
    files.map(async (file) => parseDoc(await readFile(join(docsDir, file), 'utf8'), file)),
  );
  const pack = buildPack(docs);
  const json = JSON.stringify(pack);

  await mkdir(dirname(outFile), { recursive: true });
  await writeFile(outFile, json);

  const kb = (Buffer.byteLength(json) / 1024).toFixed(1);
  console.log(`knowledge pack ${pack.version}: ${pack.docCount} docs, ${pack.chunks.length} chunks, ${kb} KB`);
}

main().catch((error: unknown) => {
  console.error(`knowledge build failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
