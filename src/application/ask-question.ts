import { composeAnswer } from '../domain/answer-policy.ts';
import { understand } from '../domain/dialect.ts';
import type { Retriever } from '../domain/ports.ts';
import type { Answer, DialectEntry, Lang } from '../domain/types.ts';

const CANDIDATES = 20;

/** Use case: a question in, an answer (or an honest "unknown") out. */
export class AskQuestion {
  readonly #retriever: Retriever;
  readonly #dialect: readonly DialectEntry[];

  constructor(retriever: Retriever, dialect: readonly DialectEntry[] = []) {
    this.#retriever = retriever;
    this.#dialect = dialect;
  }

  async execute(question: string, lang: Lang): Promise<Answer> {
    const started = performance.now();
    // Hassaniya words are translated into the documents' words before searching.
    const { query, matches } = understand(question, this.#dialect);
    const hits = await this.#retriever.search(query, { lang, limit: CANDIDATES });
    const answer = composeAnswer(hits, performance.now() - started);
    return matches.length ? { ...answer, understood: matches } : answer;
  }
}
