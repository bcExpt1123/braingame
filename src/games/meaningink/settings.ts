import { MAX_COLORS, MIN_COLORS } from '../stroop/settings';

export { MAX_COLORS, MIN_COLORS };

/** Round length, seconds. */
export const DURATIONS = [45, 60, 90] as const;

/** Share of cards where the right word names a different color than its ink, in percent. */
export const CONFLICT_RATES = [25, 50, 75] as const;
export type ConflictRate = (typeof CONFLICT_RATES)[number];

/** Blank gap between cards, so a repeat is seen as a new card. Answers in the gap are ignored. */
export const GAP_MS = 150;

export interface MeaningInkSettings {
  durationSec: number;
  /** How many colors are in play (3–6). */
  colors: number;
  conflictPct: ConflictRate;
}

export const DEFAULT_SETTINGS: MeaningInkSettings = {
  durationSec: 60,
  colors: 4,
  conflictPct: 50,
};

export function normalizeSettings(raw: unknown): MeaningInkSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<MeaningInkSettings>;
  const duration = Number(r.durationSec);
  const colors = Number(r.colors);
  const pct = Number(r.conflictPct);
  return {
    durationSec: (DURATIONS as readonly number[]).includes(duration) ? duration : DEFAULT_SETTINGS.durationSec,
    colors: Number.isInteger(colors) && colors >= MIN_COLORS && colors <= MAX_COLORS ? colors : DEFAULT_SETTINGS.colors,
    conflictPct: (CONFLICT_RATES as readonly number[]).includes(pct) ? (pct as ConflictRate) : DEFAULT_SETTINGS.conflictPct,
  };
}

export function describeSettings(s: MeaningInkSettings): string {
  return `${s.durationSec} s · ${s.colors} colors · ${s.conflictPct}% conflict`;
}
