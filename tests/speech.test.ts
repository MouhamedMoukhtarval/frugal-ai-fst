import { describe, expect, it } from 'vitest';
import { AssistantStore } from '../src/application/assistant-store.ts';
import { SyncKnowledge } from '../src/application/sync-knowledge.ts';
import { canSpeak, speechText, splitForSpeech, type VoiceMap } from '../src/domain/speech.ts';
import { LocalStoragePreferences } from '../src/infrastructure/local-storage-preferences.ts';
import { LocalStorageStats } from '../src/infrastructure/local-storage-stats.ts';
import { createMiniSearchRetriever } from '../src/infrastructure/minisearch-retriever.ts';
import { FakeConnectivity, FakeRemote, FakeSpeech, MemoryCache, release } from './fakes.ts';

describe('canSpeak', () => {
  it('uses device voices offline and network voices only online', () => {
    const voices = { fr: 'device', ar: 'network' } as const;
    expect(canSpeak(voices, 'fr', false)).toBe(true);
    expect(canSpeak(voices, 'ar', true)).toBe(true);
    expect(canSpeak(voices, 'ar', false)).toBe(false);
    expect(canSpeak(voices, 'en', true)).toBe(false);
  });
});

describe('speechText', () => {
  it('reads title, heading and passage, with pauses after list items', () => {
    const text = speechText({
      title: 'Mot de passe',
      lang: 'fr',
      heading: 'Les règles',
      text: 'Choisissez une phrase.\n\n- Au moins 12 caractères\n- Jamais deux fois le même',
    });
    expect(text).toBe(
      'Mot de passe. Les règles. Choisissez une phrase. Au moins 12 caractères. Jamais deux fois le même.',
    );
  });

  it('keeps Arabic punctuation and skips an empty heading', () => {
    expect(speechText({ title: 'كلمة السر', lang: 'ar', heading: '', text: 'هل هي قوية؟' })).toBe('كلمة السر. هل هي قوية؟');
  });

  it('announces an imagined exhibit after its title, once', () => {
    const exhibit = { title: 'La mer rendue propre', lang: 'fr' as const, kind: 'imagined' as const, year: 2041, heading: '', text: 'Des filets…' };
    expect(speechText(exhibit)).toBe('La mer rendue propre. Souvenir du futur, imaginé (2041). Des filets…');
    expect(speechText({ ...exhibit, title: '' })).not.toMatch(/imaginé/);
  });
});

describe('splitForSpeech', () => {
  it('groups sentences up to the limit', () => {
    expect(splitForSpeech('Un. Deux. Trois.', 10)).toEqual(['Un. Deux.', 'Trois.']);
  });

  it('cuts a sentence that is too long between words', () => {
    const parts = splitForSpeech('alpha beta gamma delta epsilon', 12);
    expect(parts).toEqual(['alpha beta', 'gamma delta', 'epsilon']);
    expect(parts.every((p) => p.length <= 12)).toBe(true);
  });

  it('splits on the Arabic question mark', () => {
    expect(splitForSpeech('هل هي قوية؟ نعم.', 12)).toEqual(['هل هي قوية؟', 'نعم.']);
  });

  it('returns nothing for empty text', () => {
    expect(splitForSpeech('   ')).toEqual([]);
  });
});

describe('AssistantStore read-aloud', () => {
  const makeStore = async (voices: VoiceMap, online = true, body = 'Mot de passe solide et long.') => {
    const speech = new FakeSpeech(voices);
    const connectivity = new FakeConnectivity(online);
    const remote = new FakeRemote(release([{ id: 'a', body }]));
    const cache = new MemoryCache();
    if (!online) await new SyncKnowledge(remote, cache).update();
    remote.online = online;
    const store = new AssistantStore(
      {
        remote,
        cache,
        connectivity,
        createRetriever: createMiniSearchRetriever,
        stats: new LocalStorageStats(null),
        preferences: new LocalStoragePreferences(null),
        speech,
      },
      'fr',
    );
    await store.init();
    await store.ask('mot de passe');
    return { store, speech, connectivity, turnId: store.state.turns[0].id };
  };

  it('reads the answer in its language and clears the state at the end', async () => {
    const { store, speech, turnId } = await makeStore({ fr: 'device' });
    store.listen(turnId);
    expect(store.state.speech.speakingTurn).toBe(turnId);
    expect(speech.spoken[0]).toEqual({ lang: 'fr', parts: ['Title a. Mot de passe solide et long.'] });
    speech.finish();
    expect(store.state.speech.speakingTurn).toBeNull();
  });

  it('reads every section shown, saying the title once', async () => {
    const body = '## Règles\nUn mot de passe long.\n\n## Partage\nNe donnez jamais votre mot de passe.';
    const { store, speech, turnId } = await makeStore({ fr: 'device' }, true, body);
    expect(store.state.turns[0].answer.more).toHaveLength(1);
    store.listen(turnId);
    const text = speech.spoken[0].parts.join(' ');
    expect(text).toBe('Title a. Règles. Un mot de passe long. Partage. Ne donnez jamais votre mot de passe.');
  });

  it('stops on request and when a new question is asked', async () => {
    const { store, speech, turnId } = await makeStore({ fr: 'device' });
    store.listen(turnId);
    store.stopListening();
    expect(store.state.speech.speakingTurn).toBeNull();
    store.listen(turnId);
    await store.ask('mot de passe');
    expect(store.state.speech.speakingTurn).toBeNull();
    expect(speech.stops).toBe(2);
  });

  it('does nothing without a usable voice (network voice while offline)', async () => {
    const { store, speech, turnId } = await makeStore({ fr: 'network' }, false);
    store.listen(turnId);
    expect(speech.spoken).toEqual([]);
    expect(store.state.speech.speakingTurn).toBeNull();
  });

  it('picks up voices that load after start-up', async () => {
    const { store, speech, turnId } = await makeStore({});
    store.listen(turnId);
    expect(speech.spoken).toEqual([]);
    speech.setVoices({ fr: 'device' });
    expect(store.state.speech.voices).toEqual({ fr: 'device' });
    store.listen(turnId);
    expect(speech.spoken).toHaveLength(1);
  });
});
