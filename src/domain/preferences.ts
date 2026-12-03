import { isLang, type Lang } from './types.ts';

export const TEXT_SIZES = ['normal', 'large', 'xlarge'] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

export const CONTRASTS = ['standard', 'high'] as const;
export type Contrast = (typeof CONTRASTS)[number];

/** Display choices kept on the device. `null` means "follow the device setting". */
export interface Preferences {
  lang: Lang | null;
  textSize: TextSize;
  contrast: Contrast | null;
}

export const DEFAULT_PREFERENCES: Preferences = { lang: null, textSize: 'normal', contrast: null };

/** Accept only known values from storage; anything else falls back to defaults. */
export function sanitizePreferences(value: unknown): Preferences {
  const v = (value ?? {}) as Partial<Record<keyof Preferences, unknown>>;
  return {
    lang: isLang(v.lang) ? v.lang : null,
    textSize: (TEXT_SIZES as readonly unknown[]).includes(v.textSize) ? (v.textSize as TextSize) : 'normal',
    contrast: (CONTRASTS as readonly unknown[]).includes(v.contrast) ? (v.contrast as Contrast) : null,
  };
}
