export const TRIAL_COUNTS = [12, 24, 36, 48] as const;
export const MIN_COLORS = 3;
export const MAX_COLORS = 6;
/** Share of trials where the word and the ink differ, in percent. */
export const MISMATCH_SHARES = [50, 75] as const;
export type MismatchShare = (typeof MISMATCH_SHARES)[number];

export interface StroopSettings {
  trials: number;
  /** How many colors are in play (and how many answer buttons are shown). */
  colors: number;
  mismatchPct: MismatchShare;
}

export const DEFAULT_SETTINGS: StroopSettings = {
  trials: 24,
  colors: 4,
  mismatchPct: 50,
};

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function normalizeSettings(raw: unknown): StroopSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<StroopSettings>;
  const trials = Number(r.trials);
  const pct = Number(r.mismatchPct);
  return {
    trials: (TRIAL_COUNTS as readonly number[]).includes(trials) ? trials : DEFAULT_SETTINGS.trials,
    colors: clampInt(r.colors, MIN_COLORS, MAX_COLORS, DEFAULT_SETTINGS.colors),
    mismatchPct: (MISMATCH_SHARES as readonly number[]).includes(pct) ? (pct as MismatchShare) : DEFAULT_SETTINGS.mismatchPct,
  };
}

export function describeSettings(s: StroopSettings): string {
  return `${s.trials} trials · ${s.colors} colors · ${s.mismatchPct}% mismatch`;
}
