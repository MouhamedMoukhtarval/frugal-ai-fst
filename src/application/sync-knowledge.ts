import type { KnowledgeCache, KnowledgeRemote } from '../domain/ports.ts';
import { assemblePack, checkBundle, manifestBytes, planSync } from '../domain/sync-plan.ts';
import type { KnowledgePack } from '../domain/types.ts';

export interface SyncReport {
  /** True when the device content changed. */
  changed: boolean;
  fetched: number;
  removed: number;
  /** Bytes of document files downloaded in this sync. */
  bytesDownloaded: number;
  /** Bytes of all published documents (what a full download would cost). */
  bytesTotal: number;
  docCount: number;
}

export interface SyncResult {
  pack: KnowledgePack;
  report: SyncReport;
}

/**
 * Use case: keep the device's documents in step with the published ones,
 * downloading only new or changed documents.
 */
export class SyncKnowledge {
  readonly #remote: KnowledgeRemote;
  readonly #cache: KnowledgeCache;
  readonly #now: () => Date;

  constructor(remote: KnowledgeRemote, cache: KnowledgeCache, now: () => Date = () => new Date()) {
    this.#remote = remote;
    this.#cache = cache;
    this.#now = now;
  }

  /** What is already on the device (null on first visit). Works offline. */
  async loadLocal(): Promise<KnowledgePack | null> {
    const stored = await this.#cache.load();
    return stored && stored.docs.length ? assemblePack(stored) : null;
  }

  /** Check the manifest and apply the difference. Throws if offline or on bad data. */
  async update(): Promise<SyncResult> {
    const manifest = await this.#remote.fetchManifest();
    const stored = await this.#cache.load();
    const local = new Map((stored?.docs ?? []).map((d) => [d.id, d.hash]));
    const plan = planSync(local, manifest);
    const metaChanged = stored?.version !== manifest.version;

    // Fetch everything before touching the cache, so a failure changes nothing.
    const bundles = await Promise.all(
      plan.fetch.map(async (entry) => {
        const bundle = await this.#remote.fetchDoc(entry);
        checkBundle(entry, bundle);
        return bundle;
      }),
    );

    const changed = bundles.length > 0 || plan.remove.length > 0 || metaChanged;
    if (changed) {
      await this.#cache.save({
        put: bundles,
        remove: plan.remove,
        meta: {
          version: manifest.version,
          order: manifest.docs.map((d) => d.id),
          examples: manifest.examples,
          dialect: manifest.dialect ?? [],
          synonyms: manifest.synonyms ?? [],
          syncedAt: this.#now().toISOString(),
        },
      });
    }

    const fresh = await this.#cache.load();
    if (!fresh) throw new Error('documents could not be stored on this device');
    return {
      pack: assemblePack(fresh),
      report: {
        changed,
        fetched: bundles.length,
        removed: plan.remove.length,
        bytesDownloaded: plan.fetch.reduce((sum, e) => sum + e.bytes, 0),
        bytesTotal: manifestBytes(manifest),
        docCount: manifest.docs.length,
      },
    };
  }
}
