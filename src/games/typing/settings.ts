export const LANGS = ['numbers', 'english', 'chinese', 'japanese'] as const;
export const MODES = ['keys', 'sequences', 'words', 'text'] as const;
/** Modes that only make sense for numbers. */
const NUMBERS_ONLY: readonly string[] = ['sequences'];
export const DURATIONS = [30, 60, 120] as const;

export type Lang = (typeof LANGS)[number];
export type Mode = (typeof MODES)[number];

export interface TypingSettings {
  lang: Lang;
  mode: Mode;
  /** Round length in seconds. */
  durationSec: number;
}

export const DEFAULT_SETTINGS: TypingSettings = { lang: 'english', mode: 'words', durationSec: 60 };

/** The modes offered for a language: digit sequences are for numbers only. */
export function modesFor(lang: Lang): Mode[] {
  return MODES.filter((m) => lang === 'numbers' || !NUMBERS_ONLY.includes(m));
}

export const LANG_NAME: Record<Lang, string> = { numbers: 'Numbers', english: 'English', chinese: 'Chinese', japanese: 'Japanese' };

/** What one item is in each language and mode. */
export function modeName(lang: Lang, mode: Mode): string {
  if (mode === 'sequences') return 'Sequences';
  if (mode === 'text') return lang === 'numbers' ? 'Lines' : 'Sentences';
  if (mode === 'words') return lang === 'numbers' ? 'Figures' : 'Words';
  return { numbers: 'Digits', english: 'Letters', chinese: 'Characters', japanese: 'Kana' }[lang];
}

/** How Chinese and Japanese are typed. */
export function inputHint(lang: Lang): string | null {
  if (lang === 'chinese') return 'Type the pinyin without tones (v or u for ü), or the characters with your IME.';
  if (lang === 'japanese') return 'Type romaji (shi or si, tsu or tu, nn for ん…), or kana with your IME.';
  return null;
}

function listed<T>(value: unknown, list: readonly T[], fallback: T): T {
  return list.includes(value as T) ? (value as T) : fallback;
}

export function normalizeSettings(raw: unknown): TypingSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<TypingSettings>;
  const lang = listed(r.lang, LANGS, DEFAULT_SETTINGS.lang);
  return {
    lang,
    mode: listed(r.mode, modesFor(lang), DEFAULT_SETTINGS.mode),
    durationSec: listed(Number(r.durationSec), DURATIONS as readonly number[], DEFAULT_SETTINGS.durationSec),
  };
}

export function describeSettings(s: TypingSettings): string {
  return `${LANG_NAME[s.lang]} · ${modeName(s.lang, s.mode).toLowerCase()} · ${s.durationSec} s`;
}
