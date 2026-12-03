import type { PreferencesRepository } from '../domain/ports.ts';
import { sanitizePreferences, type Preferences } from '../domain/preferences.ts';

const KEY = 'dalil.preferences.v1';

export class LocalStoragePreferences implements PreferencesRepository {
  readonly #storage: Storage | null;

  constructor(storage: Storage | null = globalThis.localStorage ?? null) {
    this.#storage = storage;
  }

  load(): Preferences {
    try {
      const raw = this.#storage?.getItem(KEY);
      return sanitizePreferences(raw ? JSON.parse(raw) : null);
    } catch {
      return sanitizePreferences(null);
    }
  }

  save(preferences: Preferences): void {
    try {
      this.#storage?.setItem(KEY, JSON.stringify(preferences));
    } catch {
      // Storage blocked: choices last for this visit only.
    }
  }
}
