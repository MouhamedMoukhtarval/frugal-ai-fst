import type {
  DocBundle,
  KnowledgeManifest,
  KnowledgePack,
  ManifestEntry,
  StoredKnowledge,
} from './types.ts';

export interface SyncPlan {
  /** Documents that are new or whose fingerprint changed. */
  fetch: ManifestEntry[];
  /** Stored documents no longer published. */
  remove: string[];
  /** Documents already up to date on the device. */
  keep: number;
}

/** Compare what the device holds (id → hash) with the published manifest. */
export function planSync(local: ReadonlyMap<string, string>, manifest: KnowledgeManifest): SyncPlan {
  const published = new Set(manifest.docs.map((d) => d.id));
  const fetch = manifest.docs.filter((entry) => local.get(entry.id) !== entry.hash);
  const remove = [...local.keys()].filter((id) => !published.has(id));
  return { fetch, remove, keep: manifest.docs.length - fetch.length };
}

/** Total size of everything published, to compare with what was downloaded. */
export const manifestBytes = (manifest: KnowledgeManifest): number =>
  manifest.docs.reduce((sum, d) => sum + d.bytes, 0);

/** A downloaded file must match the manifest entry it was fetched for. */
export function checkBundle(entry: ManifestEntry, bundle: DocBundle): void {
  if (bundle.id !== entry.id || bundle.hash !== entry.hash || !Array.isArray(bundle.chunks)) {
    throw new Error(`document ${entry.id} does not match the manifest (expected hash ${entry.hash})`);
  }
}

/** Build the searchable pack from what is stored, in manifest order. */
export function assemblePack(stored: StoredKnowledge): KnowledgePack {
  const byId = new Map(stored.docs.map((d) => [d.id, d]));
  const docs = stored.order.flatMap((id) => {
    const doc = byId.get(id);
    return doc ? [doc] : [];
  });
  return {
    version: stored.version,
    generatedAt: stored.syncedAt,
    docCount: docs.length,
    chunks: docs.flatMap((d) => d.chunks),
    examples: stored.examples,
    dialect: stored.dialect ?? [],
    synonyms: stored.synonyms ?? [],
  };
}
