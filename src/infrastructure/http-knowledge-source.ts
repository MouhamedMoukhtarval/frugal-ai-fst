import type { KnowledgeSource } from '../domain/ports.ts';
import type { KnowledgePack } from '../domain/types.ts';

function isPack(value: unknown): value is KnowledgePack {
  const v = value as KnowledgePack | null;
  return (
    !!v && typeof v.version === 'string' && Array.isArray(v.chunks) && typeof v.docCount === 'number'
  );
}

/**
 * Loads the pack over HTTP. Offline, the service worker answers from its
 * precache, so the same code path works with and without a connection.
 */
export class HttpKnowledgeSource implements KnowledgeSource {
  readonly #url: string;

  constructor(url: string) {
    this.#url = url;
  }

  async load(): Promise<KnowledgePack> {
    const response = await fetch(this.#url);
    if (!response.ok) throw new Error(`GET ${this.#url} failed with HTTP ${response.status}`);
    const data: unknown = await response.json();
    if (!isPack(data)) throw new Error(`${this.#url} is not a knowledge pack`);
    return data;
  }
}
