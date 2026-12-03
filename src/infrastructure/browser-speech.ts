import type { SpeechSynthesizer } from '../domain/ports.ts';
import type { VoiceMap } from '../domain/speech.ts';
import { isLang, type Lang } from '../domain/types.ts';

/** "ar_SA" (Android) and "ar-SA" both mean Arabic. */
const baseLang = (tag: string): string => tag.slice(0, 2).toLowerCase();

/**
 * Web Speech API adapter. Device voices (localService) are preferred: they
 * work offline and send nothing anywhere. Network voices are used only
 * online, and only when the device has no voice for that language.
 */
export class BrowserSpeech implements SpeechSynthesizer {
  readonly #synth: SpeechSynthesis;
  /** Utterances being read: kept referenced so Chrome does not drop their end events. */
  #queue: SpeechSynthesisUtterance[] = [];
  #generation = 0;

  static isSupported(): boolean {
    return 'speechSynthesis' in globalThis && 'SpeechSynthesisUtterance' in globalThis;
  }

  constructor(synth: SpeechSynthesis = globalThis.speechSynthesis) {
    this.#synth = synth;
  }

  voices(): VoiceMap {
    const map: VoiceMap = {};
    for (const voice of this.#synth.getVoices()) {
      const lang = baseLang(voice.lang);
      if (!isLang(lang)) continue;
      if (voice.localService) map[lang] = 'device';
      else map[lang] ??= 'network';
    }
    return map;
  }

  onVoicesChanged(listener: () => void): () => void {
    this.#synth.addEventListener('voiceschanged', listener);
    return () => this.#synth.removeEventListener('voiceschanged', listener);
  }

  speak(parts: string[], lang: Lang, onDone: () => void): void {
    this.stop();
    const generation = this.#generation;
    const voice = this.#pick(lang);
    let finished = false;
    const done = (): void => {
      // Ignore events from a reading that was stopped or replaced.
      if (finished || generation !== this.#generation) return;
      finished = true;
      this.#queue = [];
      onDone();
    };
    if (!parts.length) return done();

    this.#queue = parts.map((text, index) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = voice?.lang ?? lang;
      if (voice) utterance.voice = voice;
      utterance.rate = 0.95; // slightly slower: easier to follow
      utterance.onerror = done;
      if (index === parts.length - 1) utterance.onend = done;
      return utterance;
    });
    for (const utterance of this.#queue) this.#synth.speak(utterance);
  }

  stop(): void {
    this.#generation++;
    this.#queue = [];
    this.#synth.cancel();
  }

  #pick(lang: Lang): SpeechSynthesisVoice | null {
    const candidates = this.#synth.getVoices().filter((voice) => baseLang(voice.lang) === lang);
    const online = navigator.onLine;
    return (
      candidates.find((voice) => voice.localService && voice.default) ??
      candidates.find((voice) => voice.localService) ??
      (online ? (candidates.find((voice) => voice.default) ?? candidates[0]) : undefined) ??
      null
    );
  }
}
