import type { Difficulty } from '../wordstream/passages';

/** Pace: how long each line stays as the current line, and the score multiplier for it. */
export type Pace = 'relaxed' | 'steady' | 'brisk';
export const PACES: { id: Pace; label: string; lineMs: number; multiplier: number }[] = [
  { id: 'relaxed', label: 'Relaxed', lineMs: 1500, multiplier: 0.8 },
  { id: 'steady', label: 'Steady', lineMs: 1100, multiplier: 1 },
  { id: 'brisk', label: 'Brisk', lineMs: 800, multiplier: 1.25 },
];
export const paceOf = (p: Pace) => PACES.find((x) => x.id === p) ?? PACES[1];

/** Passage length; the passages are shared with Word Stream, where longer ones are also harder. */
export type Length = 'short' | 'medium' | 'long';
export const LENGTHS: { id: Length; label: string; words: number; difficulty: Difficulty }[] = [
  { id: 'short', label: 'Short', words: 80, difficulty: 'easy' },
  { id: 'medium', label: 'Medium', words: 120, difficulty: 'medium' },
  { id: 'long', label: 'Long', words: 160, difficulty: 'hard' },
];
export const lengthOf = (l: Length) => LENGTHS.find((x) => x.id === l) ?? LENGTHS[0];

export const START_WIDTHS = [1, 2, 3, 4, 5, 6] as const;
/** The adaptive width moves between these. */
export const MIN_WIDTH = 1;
export const MAX_WIDTH = 8;
export const PASSAGES_PER_GAME = 3;

export interface ColumnReaderSettings {
  /** Words per line of the first passage. */
  startWidth: number;
  pace: Pace;
  length: Length;
  /** Width goes up a word after a perfect passage and down a word after one with more than one wrong. */
  adaptive: boolean;
}

export const DEFAULT_SETTINGS: ColumnReaderSettings = { startWidth: 3, pace: 'steady', length: 'short', adaptive: true };

export function normalizeSettings(raw: unknown): ColumnReaderSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const w = Number(r.startWidth);
  return {
    startWidth: (START_WIDTHS as readonly number[]).includes(w) ? w : DEFAULT_SETTINGS.startWidth,
    pace: PACES.some((p) => p.id === r.pace) ? (r.pace as Pace) : DEFAULT_SETTINGS.pace,
    length: LENGTHS.some((l) => l.id === r.length) ? (r.length as Length) : DEFAULT_SETTINGS.length,
    adaptive: typeof r.adaptive === 'boolean' ? r.adaptive : DEFAULT_SETTINGS.adaptive,
  };
}

export const widthLabel = (n: number) => (n === 1 ? '1 word' : `${n} words`);

export function describeSettings(s: ColumnReaderSettings): string {
  return `${widthLabel(s.startWidth)} wide${s.adaptive ? ' adaptive' : ''} · ${paceOf(s.pace).label.toLowerCase()} pace · ${s.length} passages`;
}
