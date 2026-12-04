/**
 * `npm run eval`: ask every question of content/eval/questions.json to the real
 * engine (same documents, vocabularies and search as the app) and print the
 * score and every miss. Writes docs/measurements/eval.json.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AskQuestion } from '../src/application/ask-question.ts';
import { buildPack } from '../src/domain/markdown-doc.ts';
import { MiniSearchRetriever } from '../src/infrastructure/minisearch-retriever.ts';
import { loadDocs, loadVocabularies, root } from './content.ts';
import { evaluate, type EvalSet } from './evaluate.ts';

/** The same engine as the app: documents, vocabularies, search. */
export async function loadEngine(): Promise<AskQuestion> {
  return new AskQuestion(new MiniSearchRetriever(buildPack(await loadDocs())), await loadVocabularies());
}

export async function loadEvalSet(): Promise<EvalSet> {
  return JSON.parse(await readFile(join(root, 'content', 'eval', 'questions.json'), 'utf8')) as EvalSet;
}

async function main(): Promise<void> {
  const engine = await loadEngine();
  const { rows, summary: s } = await evaluate(await loadEvalSet(), (q, lang) => engine.execute(q, lang));
  const pct = (n: number, of: number) => `${n}/${of} (${Math.round((100 * n) / of)} %)`;
  console.log(`score ${pct(s.found + s.refused, s.total)}`);
  console.log(`  in scope:     found ${pct(s.found, s.inScope)} (${s.strong} strong), missed ${s.missed}, wrong ${s.wrong}`);
  console.log(`  out of scope: refused ${pct(s.refused, s.outOfScope)}, overreach ${s.overreach}`);
  for (const r of rows.filter((x) => x.outcome !== 'found' && x.outcome !== 'refused')) {
    console.log(
      `  ✗ ${r.outcome.padEnd(9)} [${r.lang}, ${r.style}] ${r.q}  →  ${r.docId ?? '—'} (${r.kind}, ${r.confidence.toFixed(2)})`,
    );
  }
  await writeFile(
    join(root, 'docs', 'measurements', 'eval.json'),
    `${JSON.stringify({ summary: s, rows }, null, 2)}\n`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
}
