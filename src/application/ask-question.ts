import { composeAnswer } from '../domain/answer-policy.ts';
import type { Retriever } from '../domain/ports.ts';
import type { Answer, Lang } from '../domain/types.ts';

const CANDIDATES = 20;

/** Use case: a question in, an answer (or an honest "unknown") out. */
export class AskQuestion {
  readonly #retriever: Retriever;

  constructor(retriever: Retriever) {
    this.#retriever = retriever;
  }

  async execute(question: string, lang: Lang): Promise<Answer> {
    const started = performance.now();
    const hits = await this.#retriever.search(question, { lang, limit: CANDIDATES });
    return composeAnswer(hits, performance.now() - started);
  }
}
