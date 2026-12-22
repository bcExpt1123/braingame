/** Letters in each word, or a mix of all of them. */
export const LENGTHS = [4, 5, 6, 7, 8, 'mixed'] as const;
export type WordLength = (typeof LENGTHS)[number];

/** How close made-up words are to the real words they come from. */
export const CLOSENESS = ['close', 'medium', 'far'] as const;
export type Closeness = (typeof CLOSENESS)[number];

/** Letters changed in a real word to make a made-up one. */
export const LETTERS_CHANGED: Record<Closeness, number> = { close: 1, medium: 2, far: 3 };

/** Round length, seconds. */
export const DURATIONS = [45, 60, 90] as const;

/** Blank before the first word. */
export const START_MS = 600;
/** Blank between words, so each one is seen as new. Answers in it are ignored. */
export const GAP_MS = 150;

export interface RealWordSettings {
  length: WordLength;
  closeness: Closeness;
  durationSec: number;
}

export const DEFAULT_SETTINGS: RealWordSettings = {
  length: 'mixed',
  closeness: 'medium',
  durationSec: 60,
};

export function normalizeSettings(raw: unknown): RealWordSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<RealWordSettings>;
  const duration = Number(r.durationSec);
  return {
    length: LENGTHS.find((l) => String(l) === String(r.length)) ?? DEFAULT_SETTINGS.length,
    closeness: CLOSENESS.find((c) => c === r.closeness) ?? DEFAULT_SETTINGS.closeness,
    durationSec: (DURATIONS as readonly number[]).includes(duration) ? duration : DEFAULT_SETTINGS.durationSec,
  };
}

export function describeSettings(s: RealWordSettings): string {
  return `${s.durationSec} s · ${s.length === 'mixed' ? '4–8' : s.length} letters · ${s.closeness}`;
}
