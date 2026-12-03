/**
 * Embed build: one file to drop into the national challenge app.
 *   dist-embed/dalil.js    classic <script> (IIFE, global `Dalil`)
 *   dist-embed/dalil.mjs   ES module for bundlers
 *   dist-embed/knowledge/  content (manifest + one file per document)
 * No service worker, no PWA manifest: the host app owns those.
 */
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

export default defineConfig({
  define: { __DALIL_VERSION__: JSON.stringify(pkg.version) },
  // Copies public/ (knowledge/ and icon.svg) next to the bundle.
  publicDir: 'public',
  build: {
    outDir: 'dist-embed',
    emptyOutDir: true,
    target: 'es2022',
    minify: true,
    lib: {
      entry: 'src/embed.ts',
      name: 'Dalil',
      formats: ['iife', 'es'],
      fileName: (format) => (format === 'es' ? 'dalil.mjs' : 'dalil.js'),
    },
  },
});
