/** Grid side: 4×4 or 5×5. */
export const SIZES = [4, 5] as const;
export type GridSize = (typeof SIZES)[number];

/** Round length, seconds. */
export const DURATIONS = [60, 90, 120, 180] as const;
export type Duration = (typeof DURATIONS)[number];

/** Shortest word that counts. The word list starts at 4 letters. */
export const MIN_LENGTHS = [4, 5] as const;
export type MinLength = (typeof MIN_LENGTHS)[number];

export interface LetterGrabSettings {
  size: GridSize;
  durationSec: Duration;
  minLength: MinLength;
}

export const DEFAULT_SETTINGS: LetterGrabSettings = {
  size: 4,
  durationSec: 120,
  minLength: 4,
};

export function normalizeSettings(raw: unknown): LetterGrabSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<LetterGrabSettings>;
  const size = Number(r.size);
  const duration = Number(r.durationSec);
  const min = Number(r.minLength);
  return {
    size: (SIZES as readonly number[]).includes(size) ? (size as GridSize) : DEFAULT_SETTINGS.size,
    durationSec: (DURATIONS as readonly number[]).includes(duration) ? (duration as Duration) : DEFAULT_SETTINGS.durationSec,
    minLength: (MIN_LENGTHS as readonly number[]).includes(min) ? (min as MinLength) : DEFAULT_SETTINGS.minLength,
  };
}

export function describeSettings(s: LetterGrabSettings): string {
  return `${s.size}×${s.size} · ${s.durationSec} s · ${s.minLength}+ letters`;
}
