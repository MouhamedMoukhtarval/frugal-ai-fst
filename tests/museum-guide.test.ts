import { describe, expect, it } from 'vitest';
import { AskQuestion } from '../src/application/ask-question.ts';
import { AssistantStore } from '../src/application/assistant-store.ts';
import { buildPack, parseDoc } from '../src/domain/markdown-doc.ts';
import { LocalStoragePreferences } from '../src/infrastructure/local-storage-preferences.ts';
import { LocalStorageStats } from '../src/infrastructure/local-storage-stats.ts';
import { createMiniSearchRetriever, MiniSearchRetriever } from '../src/infrastructure/minisearch-retriever.ts';
import { FakeConnectivity, FakeRemote, MemoryCache, release } from './fakes.ts';

const exhibit = (id: string, room: string, title: string, text: string) =>
  parseDoc(`---\nid: ${id}\ntitle: ${title}\nlang: fr\nsource: S\nroom: ${room}\nkind: guide\n---\n${text}\n`, `${id}.md`);

describe('AskQuestion in a museum room', () => {
  const ask = new AskQuestion(
    new MiniSearchRetriever(
      buildPack([
        exhibit('vaccin-sante', 'sante', 'Le vaccin contre le paludisme', 'Un vaccin contre le paludisme pour les enfants.'),
        exhibit('vaccin-espace', 'espace', 'Le vaccin des astronautes', 'Un vaccin testé en orbite.'),
        exhibit('fusee', 'espace', 'La fusée réutilisable', 'Une fusée qui revient se poser.'),
      ]),
    ),
  );

  it('answers from the whole museum without a room', async () => {
    const answer = await ask.execute('fusée réutilisable', 'fr');
    expect(answer.best?.docId).toBe('fusee');
    expect(answer.otherRoom).toBeUndefined();
  });

  it("prefers the visitor's room when it answers as well", async () => {
    expect((await ask.execute('vaccin', 'fr', 'sante')).best?.docId).toBe('vaccin-sante');
    expect((await ask.execute('vaccin', 'fr', 'espace')).best?.docId).toBe('vaccin-espace');
  });

  it('shows the way when only another room answers', async () => {
    const answer = await ask.execute('fusée réutilisable', 'fr', 'sante');
    expect(answer.best?.docId).toBe('fusee');
    expect(answer.otherRoom).toBe('espace');
  });

  it('stays honest when no room answers', async () => {
    const answer = await ask.execute('capitale du Japon', 'fr', 'sante');
    expect(answer.kind).toBe('unknown');
    expect(answer.otherRoom).toBeUndefined();
  });
});

describe('AssistantStore exhibits', () => {
  const makeStore = (online = true) =>
    new AssistantStore(
      {
        remote: Object.assign(
          new FakeRemote(
            release([
              { id: 'fusee', room: 'espace', body: 'Intro fusée.\n\n## Comment elle revient\n\nElle se pose.\n\n## Pourquoi\n\nMoins cher.' },
              { id: 'vaccin', room: 'sante', body: 'Un vaccin.' },
            ]),
          ),
          { online },
        ),
        cache: new MemoryCache(),
        connectivity: new FakeConnectivity(online),
        createRetriever: createMiniSearchRetriever,
        stats: new LocalStorageStats(null),
        preferences: new LocalStoragePreferences(null),
      },
      'fr',
    );

  it('opens a whole exhibit card, every section in order', async () => {
    const store = makeStore();
    void store.init();
    expect(await store.ready()).toBe(true);
    expect(store.openDoc('fusee')).toBe(true);
    const answer = store.state.turns[0].answer;
    expect(answer.best?.text).toBe('Intro fusée.');
    expect(answer.more?.map((c) => c.heading)).toEqual(['Comment elle revient', 'Pourquoi']);
  });

  it('refuses an unknown exhibit id', async () => {
    const store = makeStore();
    await store.init();
    expect(store.openDoc('nope')).toBe(false);
    expect(store.state.turns).toEqual([]);
  });

  it('reports a failed load instead of waiting forever', async () => {
    const store = makeStore(false);
    void store.init();
    expect(await store.ready()).toBe(false);
  });

  it('scopes questions to the room it is given', async () => {
    const store = makeStore();
    await store.init();
    store.setRoom('sante');
    await store.ask('fusée');
    expect(store.state.turns[0].answer.otherRoom).toBe('espace');
    store.setRoom(null);
    await store.ask('fusée');
    expect(store.state.turns[1].answer.otherRoom).toBeUndefined();
  });
});
