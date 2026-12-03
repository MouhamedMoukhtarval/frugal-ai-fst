import { describe, expect, it } from 'vitest';
import { AssistantStore } from '../src/application/assistant-store.ts';
import { DEFAULT_PREFERENCES, sanitizePreferences } from '../src/domain/preferences.ts';
import { LocalStoragePreferences } from '../src/infrastructure/local-storage-preferences.ts';
import { LocalStorageStats } from '../src/infrastructure/local-storage-stats.ts';
import { createMiniSearchRetriever } from '../src/infrastructure/minisearch-retriever.ts';
import { FakeConnectivity, FakeRemote, MemoryCache, release } from './fakes.ts';

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  } as Storage;
}

describe('sanitizePreferences', () => {
  it('keeps known values and replaces anything else with defaults', () => {
    expect(sanitizePreferences({ lang: 'ar', textSize: 'xlarge', contrast: 'high' })).toEqual({
      lang: 'ar',
      textSize: 'xlarge',
      contrast: 'high',
    });
    expect(sanitizePreferences({ lang: 'de', textSize: 'huge', contrast: 'neon' })).toEqual(DEFAULT_PREFERENCES);
    expect(sanitizePreferences(null)).toEqual(DEFAULT_PREFERENCES);
  });
});

describe('AssistantStore preferences', () => {
  const makeStore = (storage: Storage, detected: 'fr' | 'en' = 'fr') =>
    new AssistantStore(
      {
        remote: new FakeRemote(release([{ id: 'a', body: 'Texte.' }])),
        cache: new MemoryCache(),
        connectivity: new FakeConnectivity(true),
        createRetriever: createMiniSearchRetriever,
        stats: new LocalStorageStats(null),
        preferences: new LocalStoragePreferences(storage),
      },
      detected,
    );

  it('remembers language, text size and contrast across visits', () => {
    const storage = memoryStorage();
    const first = makeStore(storage);
    first.setLang('ar');
    first.setTextSize('large');
    first.setContrast('high');

    const next = makeStore(storage, 'en');
    expect(next.state.lang).toBe('ar'); // the user's choice beats browser detection
    expect(next.state.prefs).toEqual({ lang: 'ar', textSize: 'large', contrast: 'high' });
  });

  it('uses the detected language until the user picks one, and can go back to the device contrast', () => {
    const storage = memoryStorage();
    const store = makeStore(storage, 'en');
    expect(store.state.lang).toBe('en');
    store.setContrast('high');
    store.setContrast(null);
    expect(makeStore(storage).state.prefs.contrast).toBeNull();
  });
});
