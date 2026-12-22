export const WORD_COUNTS = [3, 4, 5] as const;
export const PUZZLE_COUNTS = [8, 12, 16] as const;
/** Seconds per puzzle; 0 = no limit. */
export const TIME_LIMITS = [0, 30, 15] as const;

export interface WordScaleSettings {
  words: number;
  puzzles: number;
  limitSec: number;
}

export const DEFAULT_SETTINGS: WordScaleSettings = { words: 4, puzzles: 12, limitSec: 30 };

const pick = (list: readonly number[], v: unknown, fallback: number) => (list.includes(Number(v)) ? Number(v) : fallback);

export function normalizeSettings(raw: unknown): WordScaleSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<WordScaleSettings>;
  return {
    words: pick(WORD_COUNTS, r.words, DEFAULT_SETTINGS.words),
    puzzles: pick(PUZZLE_COUNTS, r.puzzles, DEFAULT_SETTINGS.puzzles),
    limitSec: pick(TIME_LIMITS, r.limitSec, DEFAULT_SETTINGS.limitSec),
  };
}

export const limitText = (sec: number) => (sec ? `${sec} s` : 'no limit');

export function describeSettings(s: WordScaleSettings): string {
  return `${s.words} words · ${s.puzzles} puzzles · ${limitText(s.limitSec)}`;
}
