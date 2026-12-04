import type { KnowledgeRemote } from '../domain/ports.ts';
import type { DocBundle, KnowledgeManifest, ManifestEntry } from '../domain/types.ts';

function isManifest(value: unknown): value is KnowledgeManifest {
  const v = value as KnowledgeManifest | null;
  return !!v && typeof v.version === 'string' && Array.isArray(v.docs) && Array.isArray(v.examples) && (v.dialect === undefined || Array.isArray(v.dialect)) &&
    (v.synonyms === undefined || Array.isArray(v.synonyms)) && (v.rooms === undefined || Array.isArray(v.rooms));
}

/**
 * Reads the published content over HTTP.
 * - The manifest is revalidated on every check (`no-cache`): when nothing
 *   changed the server answers 304 and almost nothing is transferred.
 * - Document files are named by their fingerprint, so a cached copy is
 *   always valid and only new fingerprints are downloaded.
 */
export class HttpKnowledgeRemote implements KnowledgeRemote {
  readonly #manifestUrl: URL;

  /** `manifestUrl` must be absolute (resolve it against the page first). */
  constructor(manifestUrl: string | URL) {
    this.#manifestUrl = new URL(manifestUrl);
  }

  async fetchManifest(): Promise<KnowledgeManifest> {
    const data = await this.#getJson(this.#manifestUrl, 'no-cache');
    if (!isManifest(data)) throw new Error(`${this.#manifestUrl.pathname} is not a knowledge manifest`);
    return data;
  }

  async fetchDoc(entry: ManifestEntry): Promise<DocBundle> {
    return (await this.#getJson(new URL(entry.file, this.#manifestUrl), 'default')) as DocBundle;
  }

  async #getJson(url: URL, cache: RequestCache): Promise<unknown> {
    const response = await fetch(url, { cache });
    if (!response.ok) throw new Error(`GET ${url.pathname} failed with HTTP ${response.status}`);
    return response.json();
  }
}
