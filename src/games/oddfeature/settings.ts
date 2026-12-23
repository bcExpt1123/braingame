/** Objects on a board: one unique object plus pairs, so always an odd number. */
export const COUNTS = [7, 11, 15, 19, 23] as const;
/** Features that vary: shape and color, then pattern, then size. */
export const FEATURE_COUNTS = [2, 3, 4] as const;
export const ROUND_COUNTS = [8, 12, 16] as const;
export const BOARD_TIMES = [10, 20, 30] as const;

export interface OddFeatureSettings {
  count: number;
  features: number;
  rounds: number;
  secondsPerBoard: number;
}

export const DEFAULT_SETTINGS: OddFeatureSettings = { count: 11, features: 3, rounds: 12, secondsPerBoard: 20 };

function pick(list: readonly number[], raw: unknown, fallback: number): number {
  const n = Number(raw);
  return list.includes(n) ? n : fallback;
}

export function normalizeSettings(raw: unknown): OddFeatureSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof OddFeatureSettings, unknown>>;
  return {
    count: pick(COUNTS, r.count, DEFAULT_SETTINGS.count),
    features: pick(FEATURE_COUNTS, r.features, DEFAULT_SETTINGS.features),
    rounds: pick(ROUND_COUNTS, r.rounds, DEFAULT_SETTINGS.rounds),
    secondsPerBoard: pick(BOARD_TIMES, r.secondsPerBoard, DEFAULT_SETTINGS.secondsPerBoard),
  };
}

export function describeSettings(s: OddFeatureSettings): string {
  return `${s.count} objects · ${s.features} features · ${s.rounds} boards · ${s.secondsPerBoard} s`;
}
