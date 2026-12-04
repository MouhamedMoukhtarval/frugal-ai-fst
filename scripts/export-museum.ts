/**
 * Copy the built guide into the Mémoire 2046 app (its public/dalil/ folder).
 *
 *   npm run build:embed
 *   npm run export:museum -- <path to the memoire2046 project>
 *   (or MUSEUM_DIR=<path> npm run export:museum)
 *
 * Copies dist-embed/dalil.js and dist-embed/knowledge/ (replaced whole, so
 * removed cards disappear too). The museum's DalilGuide component loads them
 * from /dalil/.
 */
import { cp, mkdir, rm, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { root } from './content.ts';

async function main(): Promise<void> {
  const arg = process.argv[2] ?? process.env.MUSEUM_DIR;
  if (!arg) throw new Error('give the memoire2046 folder: npm run export:museum -- <path> (or MUSEUM_DIR=<path>)');
  const museum = resolve(arg);
  await stat(join(museum, 'src', 'components', 'DalilGuide.tsx')).catch(() => {
    throw new Error(`${museum} is not the Mémoire 2046 app with DalilGuide.tsx`);
  });
  const from = join(root, 'dist-embed');
  await stat(join(from, 'dalil.js')).catch(() => {
    throw new Error('dist-embed/dalil.js is missing: run npm run build:embed first');
  });
  const to = join(museum, 'public', 'dalil');
  await mkdir(to, { recursive: true });
  await cp(join(from, 'dalil.js'), join(to, 'dalil.js'));
  await rm(join(to, 'knowledge'), { recursive: true, force: true });
  await cp(join(from, 'knowledge'), join(to, 'knowledge'), { recursive: true });
  console.log(`exported dalil.js + knowledge/ to ${to}`);
}

main().catch((error: unknown) => {
  console.error(`export failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
