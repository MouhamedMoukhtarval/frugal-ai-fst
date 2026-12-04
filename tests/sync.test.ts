import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { AssistantStore } from '../src/application/assistant-store.ts';
import { SyncKnowledge } from '../src/application/sync-knowledge.ts';
import { planSync } from '../src/domain/sync-plan.ts';
import { IndexedDbKnowledgeCache } from '../src/infrastructure/indexeddb-knowledge-cache.ts';
import { LocalStoragePreferences } from '../src/infrastructure/local-storage-preferences.ts';
import { LocalStorageStats } from '../src/infrastructure/local-storage-stats.ts';
import { createMiniSearchRetriever } from '../src/infrastructure/minisearch-retriever.ts';
import { FakeConnectivity, FakeRemote, MemoryCache, release } from './fakes.ts';

const V1 = [
  { id: 'a', body: 'Mot de passe solide et long.' },
  { id: 'b', body: 'Arnaque par SMS.' },
  { id: 'c', body: 'Forfait internet.' },
];

describe('planSync (domain)', () => {
  it('fetches new and changed documents, removes unpublished ones', () => {
    const { manifest } = release(V1);
    const local = new Map([
      ['a', manifest.docs[0].hash], // unchanged
      ['b', 'old-hash'], // changed
      ['gone', 'x'], // removed upstream
    ]);
    const plan = planSync(local, manifest);
    expect(plan.fetch.map((e) => e.id)).toEqual(['b', 'c']);
    expect(plan.remove).toEqual(['gone']);
    expect(plan.keep).toBe(1);
  });

  it('gives the same fingerprint for unchanged content', () => {
    expect(release(V1).manifest.docs.map((d) => d.hash)).toEqual(
      release(V1).manifest.docs.map((d) => d.hash),
    );
  });
});

describe('SyncKnowledge (feature 4: download only what changed)', () => {
  it('downloads everything on first visit, then nothing when unchanged', async () => {
    const remote = new FakeRemote(release(V1));
    const sync = new SyncKnowledge(remote, new MemoryCache());

    const first = await sync.update();
    expect(remote.fetched).toEqual(['a', 'b', 'c']);
    expect(first.report).toMatchObject({ changed: true, fetched: 3, docCount: 3 });
    expect(first.report.bytesDownloaded).toBe(first.report.bytesTotal);

    remote.fetched = [];
    const second = await sync.update();
    expect(remote.fetched).toEqual([]);
    expect(second.report).toMatchObject({ changed: false, fetched: 0, bytesDownloaded: 0 });
    expect(second.pack.docCount).toBe(3);
  });

  it('fetches only the edited document and drops a deleted one', async () => {
    const remote = new FakeRemote(release(V1));
    const sync = new SyncKnowledge(remote, new MemoryCache());
    await sync.update();

    remote.fetched = [];
    remote.publish(release([{ id: 'a', body: 'Mot de passe: au moins 12 caractères.' }, V1[1]]));
    const { pack, report } = await sync.update();

    expect(remote.fetched).toEqual(['a']);
    expect(report).toMatchObject({ changed: true, fetched: 1, removed: 1, docCount: 2 });
    expect(report.bytesDownloaded).toBeLessThan(report.bytesTotal);
    expect(pack.chunks.map((c) => c.docId)).toEqual(['a', 'b']);
    expect(pack.chunks[0].text).toContain('12 caractères');
  });

  it('changes nothing on the device when a download is invalid', async () => {
    const remote = new FakeRemote(release(V1));
    const cache = new MemoryCache();
    const sync = new SyncKnowledge(remote, cache);
    await sync.update();
    const before = await cache.load();

    remote.publish(release([{ id: 'a', body: 'Nouveau texte.' }, { id: 'b', body: 'Autre.' }]));
    remote.corrupt.add('b');
    await expect(sync.update()).rejects.toThrow(/does not match the manifest/);
    expect(await cache.load()).toEqual(before);
  });

  it('updates example questions even when no document file changed', async () => {
    const remote = new FakeRemote(release(V1));
    const sync = new SyncKnowledge(remote, new MemoryCache());
    await sync.update();

    remote.fetched = [];
    remote.publish(release([{ ...V1[0], question: 'Comment ?' }, V1[1], V1[2]]));
    const { pack, report } = await sync.update();
    expect(remote.fetched).toEqual([]);
    expect(report.changed).toBe(true);
    expect(pack.examples).toEqual([{ docId: 'a', lang: 'fr', question: 'Comment ?' }]);
  });

  it('delivers an edited dialect vocabulary like a content update', async () => {
    const remote = new FakeRemote(release(V1));
    const sync = new SyncKnowledge(remote, new MemoryCache());
    const first = await sync.update();
    expect(first.pack.dialect).toEqual([]);

    const vocabulary = [{ term: 'zorblak', means: ['mot de passe'] }];
    remote.fetched = [];
    remote.publish(release(V1, { dialect: vocabulary }));
    const { pack, report } = await sync.update();
    expect(remote.fetched).toEqual([]);
    expect(report.changed).toBe(true);
    expect(pack.version).not.toBe(first.pack.version);
    expect(pack.dialect).toEqual(vocabulary);
  });
});

describe('IndexedDbKnowledgeCache (adapter)', () => {
  it('round-trips documents and applies put/remove in one transaction', async () => {
    const factory = new IDBFactory();
    const cache = new IndexedDbKnowledgeCache(factory, 'test');
    expect(await cache.load()).toBeNull();

    const remote = new FakeRemote(release(V1));
    await new SyncKnowledge(remote, cache).update();
    remote.publish(release([V1[0], { id: 'b', body: 'Arnaque modifiée.' }]));
    await new SyncKnowledge(remote, cache).update();

    // A new instance (like a page reload) sees the saved state.
    const reloaded = await new IndexedDbKnowledgeCache(factory, 'test').load();
    expect(reloaded?.order).toEqual(['a', 'b']);
    expect(reloaded?.docs.map((d) => d.id).sort()).toEqual(['a', 'b']);
    expect(reloaded?.docs.find((d) => d.id === 'b')?.chunks[0].text).toBe('Arnaque modifiée.');
  });
});

describe('AssistantStore with sync', () => {
  const makeStore = (online: boolean, cache = new MemoryCache(), remote = new FakeRemote(release(V1))) => {
    const connectivity = new FakeConnectivity(online);
    remote.online = online;
    const store = new AssistantStore(
      { remote, cache, connectivity, createRetriever: createMiniSearchRetriever, stats: new LocalStorageStats(null), preferences: new LocalStoragePreferences(null) },
      'fr',
    );
    return { store, connectivity, remote, cache };
  };

  it('first visit online: syncs and becomes ready', async () => {
    const { store } = makeStore(true);
    await store.init();
    expect(store.state.status).toBe('ready');
    expect(store.state.sync).toMatchObject({ phase: 'done', docCount: 3 });
  });

  it('first visit offline with nothing stored: shows the error state', async () => {
    const { store } = makeStore(false);
    await store.init();
    expect(store.state.status).toBe('error');
  });

  it('later visit offline: answers from stored documents', async () => {
    const cache = new MemoryCache();
    await new SyncKnowledge(new FakeRemote(release(V1)), cache).update();
    const { store } = makeStore(false, cache);
    await store.init();
    expect(store.state.status).toBe('ready');
    expect(store.state.sync.phase).toBe('offline');
    await store.ask('mot de passe solide');
    expect(store.state.turns[0].answer.best?.docId).toBe('a');
  });

  it('syncs again when the connection comes back, keeping the conversation', async () => {
    const cache = new MemoryCache();
    await new SyncKnowledge(new FakeRemote(release(V1)), cache).update();
    const { store, connectivity, remote } = makeStore(false, cache);
    await store.init();
    await store.ask('arnaque sms');

    remote.publish(release([...V1, { id: 'd', body: 'Données personnelles et vie privée.' }]));
    remote.online = true;
    connectivity.set(true);
    await store.syncNow();

    expect(remote.fetched).toEqual(['d']);
    expect(store.state.turns).toHaveLength(1);
    await store.ask('vie privée données personnelles');
    expect(store.state.turns[1].answer.best?.docId).toBe('d');
  });

  it('a failed update keeps answering from stored documents', async () => {
    const cache = new MemoryCache();
    await new SyncKnowledge(new FakeRemote(release(V1)), cache).update();
    const remote = new FakeRemote(release(V1));
    const { store } = makeStore(true, cache, remote);
    remote.publish(release([{ id: 'a', body: 'x' }]));
    remote.corrupt.add('a');
    await store.init();
    expect(store.state.status).toBe('ready');
    expect(store.state.sync.phase).toBe('failed');
  });
});
