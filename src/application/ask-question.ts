import { composeAnswer } from '../domain/answer-policy.ts';
import type { Retriever } from '../domain/ports.ts';
import type { Answer, AnswerKind, Lang, Vocabularies, VocabularyEntry } from '../domain/types.ts';
import { findTerms } from '../domain/vocabulary.ts';

const CANDIDATES = 20;

/** How much an answer says: a room's own answer wins unless the museum has a stronger kind. */
const STRENGTH: Record<AnswerKind, number> = { unknown: 0, partial: 1, answer: 2 };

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

  /**
   * `room`: the visitor's room. Its exhibits answer first; when the whole
   * museum has a clearly stronger answer (a full answer instead of a partial
   * one, or any answer instead of none), that one is shown, marked `otherRoom`.
   */
  async execute(question: string, lang: Lang, room: string | null = null): Promise<Answer> {
    const started = performance.now();
    // Hassaniya words and synonyms are searched with the documents' words too.
    const understood = findTerms(question, this.#dialect);
    const expansions = [...understood, ...findTerms(question, this.#synonyms)];
    const search = (scope?: string) =>
      this.#retriever.search(question, { lang, limit: CANDIDATES, expansions, ...(scope ? { room: scope } : {}) });
    let answer = composeAnswer(await search(), 0);
    if (room) {
      const inRoom = composeAnswer(await search(room), 0);
      if (STRENGTH[inRoom.kind] >= STRENGTH[answer.kind]) answer = inRoom;
      else if (answer.best?.room && answer.best.room !== room) answer = { ...answer, otherRoom: answer.best.room };
    }
    answer = { ...answer, elapsedMs: performance.now() - started };
    // Only the dialect is shown: synonyms are ordinary language.
    return understood.length ? { ...answer, understood } : answer;
  }

}
