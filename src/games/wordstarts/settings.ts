export const DURATIONS = [60, 90, 120, 180] as const;
export const PREFIX_LENGTHS = [2, 3] as const;
export type PrefixLength = (typeof PREFIX_LENGTHS)[number];
export const MIN_LENGTHS = [3, 4, 5, 6] as const;

export interface WordStartsSettings {
  durationSec: number;
  prefixLength: PrefixLength;
  minLength: number;
}

export const DEFAULT_SETTINGS: WordStartsSettings = { durationSec: 90, prefixLength: 3, minLength: 4 };

function pick(list: readonly number[], raw: unknown, fallback: number): number {
  const n = Number(raw);
  return list.includes(n) ? n : fallback;
}

export function normalizeSettings(raw: unknown): WordStartsSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof WordStartsSettings, unknown>>;
  return {
    durationSec: pick(DURATIONS, r.durationSec, DEFAULT_SETTINGS.durationSec),
    prefixLength: pick(PREFIX_LENGTHS, r.prefixLength, DEFAULT_SETTINGS.prefixLength) as PrefixLength,
    minLength: pick(MIN_LENGTHS, r.minLength, DEFAULT_SETTINGS.minLength),
  };
}

/** Words must be longer than the prefix itself. */
export function effectiveMin(s: Pick<WordStartsSettings, 'prefixLength' | 'minLength'>): number {
  return Math.max(s.minLength, s.prefixLength + 1);
}

export function describeSettings(s: WordStartsSettings): string {
  return `${s.durationSec} s · ${s.prefixLength}-letter start · ${effectiveMin(s)}+ letters`;
}
