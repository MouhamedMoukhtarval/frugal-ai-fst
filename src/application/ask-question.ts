import { composeAnswer } from '../domain/answer-policy.ts';
import type { Retriever } from '../domain/ports.ts';
import type { Answer, Lang, Vocabularies, VocabularyEntry } from '../domain/types.ts';
import { findTerms } from '../domain/vocabulary.ts';

const CANDIDATES = 20;

/** Use case: a question in, an answer (or an honest "unknown") out. */
export class AskQuestion {
  readonly #retriever: Retriever;
  readonly #dialect: readonly VocabularyEntry[];
  readonly #synonyms: readonly VocabularyEntry[];

  constructor(retriever: Retriever, { dialect = [], synonyms = [] }: Vocabularies = {}) {
    this.#retriever = retriever;
    this.#dialect = dialect;
    this.#synonyms = synonyms;
  }

  async execute(question: string, lang: Lang): Promise<Answer> {
    const started = performance.now();
    // Hassaniya words and synonyms are searched with the documents' words too.
    const understood = findTerms(question, this.#dialect);
    const expansions = [...understood, ...findTerms(question, this.#synonyms)];
    const hits = await this.#retriever.search(question, { lang, limit: CANDIDATES, expansions });
    const answer = composeAnswer(hits, performance.now() - started);
    // Only the dialect is shown: synonyms are ordinary language.
    return understood.length ? { ...answer, understood } : answer;
  }
}
