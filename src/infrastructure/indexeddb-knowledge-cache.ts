import type { CacheChange, KnowledgeCache } from '../domain/ports.ts';
import type { DocBundle, StoredKnowledge } from '../domain/types.ts';

/*
 * IndexedDB database "dalil", version 1
 *   docs  keyPath "id"  → DocBundle { id, hash, chunks }
 *   meta  key "state"   → { version, order, examples, dialect, synonyms, syncedAt }
 * Plain IndexedDB with tiny promise helpers: no wrapper library.
 */
const DB_VERSION = 1;
const DOCS = 'docs';
const META = 'meta';
const STATE_KEY = 'state';

type Meta = CacheChange['meta'];

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function completed(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

export class IndexedDbKnowledgeCache implements KnowledgeCache {
  readonly #factory: IDBFactory;
  readonly #name: string;
  #db: Promise<IDBDatabase> | null = null;

  constructor(factory: IDBFactory = indexedDB, name = 'dalil') {
    this.#factory = factory;
    this.#name = name;
  }

  #open(): Promise<IDBDatabase> {
    this.#db ??= new Promise((resolve, reject) => {
      const req = this.#factory.open(this.#name, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DOCS)) db.createObjectStore(DOCS, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(META)) db.createObjectStore(META);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        this.#db = null;
        reject(req.error);
      };
    });
    return this.#db;
  }

  async load(): Promise<StoredKnowledge | null> {
    const db = await this.#open();
    const tx = db.transaction([DOCS, META], 'readonly');
    const [meta, docs] = await Promise.all([
      request(tx.objectStore(META).get(STATE_KEY) as IDBRequest<Meta | undefined>),
      request(tx.objectStore(DOCS).getAll() as IDBRequest<DocBundle[]>),
    ]);
    return meta ? { ...meta, docs } : null;
  }

  /** One read-write transaction: either every change lands or none does. */
  async save(change: CacheChange): Promise<void> {
    const db = await this.#open();
    const tx = db.transaction([DOCS, META], 'readwrite');
    const docs = tx.objectStore(DOCS);
    for (const bundle of change.put) docs.put(bundle);
    for (const id of change.remove) docs.delete(id);
    tx.objectStore(META).put(change.meta, STATE_KEY);
    await completed(tx);
  }
}
