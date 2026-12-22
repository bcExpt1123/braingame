export const SIZES = [
  { id: 12, cols: 3, rows: 4 },
  { id: 20, cols: 4, rows: 5 },
  { id: 30, cols: 5, rows: 6 },
] as const;
/** Blank between the two views, ms. */
export const BLANKS = [200, 500, 1000] as const;
export const ROUND_COUNTS = [10, 15, 20] as const;
/** Seconds to find the change. */
export const LIMITS = [5, 10, 15] as const;

export interface TowerWatchSettings {
  windows: number;
  blankMs: number;
  rounds: number;
  limitSec: number;
}

export const DEFAULT_SETTINGS: TowerWatchSettings = { windows: 20, blankMs: 500, rounds: 15, limitSec: 10 };

const pick = (list: readonly number[], v: unknown, fallback: number) => (list.includes(Number(v)) ? Number(v) : fallback);

export function normalizeSettings(raw: unknown): TowerWatchSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<TowerWatchSettings>;
  return {
    windows: pick(
      SIZES.map((s) => s.id),
      r.windows,
      DEFAULT_SETTINGS.windows,
    ),
    blankMs: pick(BLANKS, r.blankMs, DEFAULT_SETTINGS.blankMs),
    rounds: pick(ROUND_COUNTS, r.rounds, DEFAULT_SETTINGS.rounds),
    limitSec: pick(LIMITS, r.limitSec, DEFAULT_SETTINGS.limitSec),
  };
}

export const sizeOf = (windows: number) => SIZES.find((s) => s.id === windows) ?? SIZES[1];

export function describeSettings(s: TowerWatchSettings): string {
  return `${s.windows} windows · blank ${s.blankMs} ms · ${s.rounds} rounds · ${s.limitSec} s`;
}
