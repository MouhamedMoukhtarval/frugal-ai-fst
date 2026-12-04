/**
 * Read-aloud rules (pure): what to say, how to cut it, and when it is possible.
 * The voice itself comes from the device (SpeechSynthesizer port).
 */
import { imaginedLabel } from './museum.ts';
import type { Chunk, Lang } from './types.ts';

/** Where a voice runs: on the device (works offline) or a network voice. */
export type VoiceSource = 'device' | 'network';

/** Best voice available per language. */
export type VoiceMap = Partial<Record<Lang, VoiceSource>>;

/** Device voices always work; network voices only while online. */
export function canSpeak(voices: VoiceMap, lang: Lang, online: boolean): boolean {
  const source = voices[lang];
  return source === 'device' || (source === 'network' && online);
}

/**
 * The answer as one text to read: title, section, then the passage. An
 * imagined exhibit is announced as such right after its title.
 */
export function speechText(chunk: Pick<Chunk, 'title' | 'heading' | 'text' | 'lang' | 'kind' | 'year'>): string {
  const body = chunk.text
    .split('\n')
    .map((line) => line.replace(/^- /, '').trim())
    .filter(Boolean)
    // A list item without final punctuation still needs a pause.
    .map((line) => (/[.!?؟:;،…]$/.test(line) ? line : `${line}.`));
  const fiction = chunk.title && chunk.kind === 'imagined' ? imaginedLabel(chunk.lang, chunk.year) : '';
  return [chunk.title, fiction, chunk.heading, ...body]
    .filter(Boolean)
    .map((part) => (/[.!?؟:;،…]$/.test(part) ? part : `${part}.`))
    .join(' ');
}

/**
 * Cut the text into utterances of at most `max` characters, at sentence ends
 * when possible (some engines stop reading long utterances after ~15 s).
 */
export function splitForSpeech(text: string, max = 200): string[] {
  const sentences = text.match(/[^.!?؟]+[.!?؟]*\s*/g) ?? [];
  const parts: string[] = [];
  let current = '';
  const push = (): void => {
    if (current.trim()) parts.push(current.trim());
    current = '';
  };
  for (const sentence of sentences) {
    if (current && current.length + sentence.length > max) push();
    if (sentence.length <= max) {
      current += sentence;
      continue;
    }
    // A single sentence longer than max: cut between words.
    for (const word of sentence.split(/\s+/)) {
      if (current && current.length + word.length + 1 > max) push();
      current += `${word} `;
    }
  }
  push();
  return parts;
}
