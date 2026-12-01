export const DURATIONS = [60, 90, 120, 180] as const;
/** Word lengths the form offers to start at. */
export const START_LENGTHS = [4, 5, 6] as const;

export interface AnagramSettings {
  /** Round length in seconds. */
  durationSec: number;
  /** Letters in the first word; words get longer as you solve them. */
  startLength: number;
}

export const DEFAULT_SETTINGS: AnagramSettings = {
  durationSec: 90,
  startLength: 4,
};

export function normalizeSettings(raw: unknown): AnagramSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<AnagramSettings>;
  const duration = Number(r.durationSec);
  const length = Number(r.startLength);
  return {
    durationSec: (DURATIONS as readonly number[]).includes(duration) ? duration : DEFAULT_SETTINGS.durationSec,
    startLength: (START_LENGTHS as readonly number[]).includes(length) ? length : DEFAULT_SETTINGS.startLength,
  };
}

export function describeSettings(s: AnagramSettings): string {
  return `${s.durationSec} s · from ${s.startLength} letters`;
}
