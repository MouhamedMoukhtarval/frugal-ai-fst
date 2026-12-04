import type { Vocabularies } from '../src/domain/types.ts';
import { buildRelease, parseDoc } from '../src/domain/markdown-doc.ts';
import type {
  CacheChange,
  ConnectivityMonitor,
  KnowledgeCache,
  KnowledgeRemote,
  RuntimeMetrics,
  ShareTarget,
  SpeechSynthesizer,
} from '../src/domain/ports.ts';
import type { RuntimeSnapshot } from '../src/domain/measures.ts';
import type { VoiceMap } from '../src/domain/speech.ts';
import type { DocBundle, KnowledgeManifest, Lang, ManifestEntry, StoredKnowledge } from '../src/domain/types.ts';

/** Make a small published release from (id, body) pairs. */
export function release(docs: { id: string; body: string; question?: string; room?: string }[], vocabularies: Vocabularies = {}) {
  const parsed = docs.map((d) =>
    parseDoc(
      `---\nid: ${d.id}\ntitle: Title ${d.id}\nlang: fr\nsource: Src ${d.id}\nroom: ${d.room ?? 'hall'}\nkind: guide\n${
        d.question ? `question: ${d.question}\n` : ''
      }---\n${d.body}`,
      `${d.id}.md`,
    ),
  );
  return buildRelease(parsed, new Date('2026-12-01T00:00:00Z'), vocabularies);
}

/** Serves a release from memory and records which documents were fetched. */
export class FakeRemote implements KnowledgeRemote {
  fetched: string[] = [];
  online = true;
  corrupt = new Set<string>();
  #manifest: KnowledgeManifest;
  #files = new Map<string, DocBundle>();

  constructor(r: ReturnType<typeof release>) {
    this.#manifest = r.manifest;
    this.publish(r);
  }

  publish(r: ReturnType<typeof release>): void {
    this.#manifest = r.manifest;
    for (const f of r.files) this.#files.set(f.file, JSON.parse(f.json) as DocBundle);
  }

  async fetchManifest(): Promise<KnowledgeManifest> {
    if (!this.online) throw new TypeError('Failed to fetch');
    return structuredClone(this.#manifest);
  }

  async fetchDoc(entry: ManifestEntry): Promise<DocBundle> {
    if (!this.online) throw new TypeError('Failed to fetch');
    this.fetched.push(entry.id);
    const bundle = structuredClone(this.#files.get(entry.file)!);
    if (this.corrupt.has(entry.id)) bundle.hash = 'tampered';
    return bundle;
  }
}

export class MemoryCache implements KnowledgeCache {
  docs = new Map<string, DocBundle>();
  meta: CacheChange['meta'] | null = null;

  async load(): Promise<StoredKnowledge | null> {
    return this.meta ? structuredClone({ ...this.meta, docs: [...this.docs.values()] }) : null;
  }

  async save(change: CacheChange): Promise<void> {
    for (const b of change.put) this.docs.set(b.id, structuredClone(b));
    for (const id of change.remove) this.docs.delete(id);
    this.meta = structuredClone(change.meta);
  }
}

export class FakeConnectivity implements ConnectivityMonitor {
  #online: boolean;
  #listeners = new Set<(online: boolean) => void>();

  constructor(online = true) {
    this.#online = online;
  }

  isOnline(): boolean {
    return this.#online;
  }

  subscribe(listener: (online: boolean) => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  set(online: boolean): void {
    this.#online = online;
    for (const l of this.#listeners) l(online);
  }
}

/** Records what would be read aloud; `finish()` plays the end of the reading. */
export class FakeSpeech implements SpeechSynthesizer {
  spoken: { parts: string[]; lang: Lang }[] = [];
  stops = 0;
  #voices: VoiceMap;
  #onDone: (() => void) | null = null;
  #listeners = new Set<() => void>();

  constructor(voices: VoiceMap = {}) {
    this.#voices = voices;
  }

  voices(): VoiceMap {
    return this.#voices;
  }

  /** Simulates voices arriving after start-up. */
  setVoices(voices: VoiceMap): void {
    this.#voices = voices;
    for (const l of this.#listeners) l();
  }

  onVoicesChanged(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  speak(parts: string[], lang: Lang, onDone: () => void): void {
    this.spoken.push({ parts, lang });
    this.#onDone = onDone;
  }

  stop(): void {
    this.stops++;
    this.#onDone = null;
  }

  finish(): void {
    this.#onDone?.();
    this.#onDone = null;
  }
}

/** Records what was handed to the share sheet or the clipboard. */
export class FakeShare implements ShareTarget {
  shared: { text: string; title: string }[] = [];
  copied: string[] = [];
  native = true;

  canShareNative(): boolean {
    return this.native;
  }

  async shareNative(text: string, title: string): Promise<boolean> {
    this.shared.push({ text, title });
    return true;
  }

  async copy(text: string): Promise<boolean> {
    this.copied.push(text);
    return true;
  }
}

/** A clock that ticks 1 ms per reading, and a configurable request count. */
export class FakeMetrics implements RuntimeMetrics {
  #clock = 0;
  requestsPerAnswer = 0;

  now(): number {
    return (this.#clock += 1);
  }

  requestsBetween(): number {
    return this.requestsPerAnswer;
  }

  async snapshot(): Promise<RuntimeSnapshot> {
    return {
      code: { decoded: 100, encoded: 40, transferred: 0 },
      storageBytes: 1000,
      heapBytes: null,
      device: { cores: 4, memoryGb: 2, connection: '3g', saveData: true },
    };
  }
}
