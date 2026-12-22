export const LENGTHS = ['short', 'medium', 'long', 'mixed'] as const;
export type SentenceLength = (typeof LENGTHS)[number];

/** Words per sentence, shown in the settings (the tests hold the sentences to it). */
export const WORD_RANGE: Record<SentenceLength, readonly [number, number]> = {
  short: [3, 5],
  medium: [6, 8],
  long: [9, 12],
  mixed: [3, 12],
};

/** Round length, seconds. */
export const DURATIONS = [60, 90, 120] as const;

/** Blank before the first sentence. */
export const START_MS = 600;
/** Blank between sentences, so each one is seen as new. Answers in it are ignored. */
export const GAP_MS = 200;

export interface SenseSettings {
  length: SentenceLength;
  durationSec: number;
}

export const DEFAULT_SETTINGS: SenseSettings = {
  length: 'medium',
  durationSec: 60,
};

export function normalizeSettings(raw: unknown): SenseSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<SenseSettings>;
  const duration = Number(r.durationSec);
  return {
    length: LENGTHS.find((l) => l === r.length) ?? DEFAULT_SETTINGS.length,
    durationSec: (DURATIONS as readonly number[]).includes(duration) ? duration : DEFAULT_SETTINGS.durationSec,
  };
}

export function describeSettings(s: SenseSettings): string {
  return `${s.durationSec} s · ${s.length} sentences`;
}
