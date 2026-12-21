export const CONTENTS = ['words', 'numbers', 'mixed'] as const;
export type Content = (typeof CONTENTS)[number];

export const CONTENT_LABELS: Record<Content, string> = { words: 'Words', numbers: 'Numbers', mixed: 'Mixed' };

/** Letters or digits in each item (a dropped character makes one side one shorter). */
export const LENGTHS = [4, 6, 8] as const;
export type ItemLength = (typeof LENGTHS)[number];

/** Round length, seconds. */
export const DURATIONS = [45, 60, 90] as const;

export interface TwinWordsSettings {
  content: Content;
  length: ItemLength;
  durationSec: number;
}

export const DEFAULT_SETTINGS: TwinWordsSettings = {
  content: 'words',
  length: 6,
  durationSec: 60,
};

export function normalizeSettings(raw: unknown): TwinWordsSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<TwinWordsSettings>;
  const length = Number(r.length);
  const duration = Number(r.durationSec);
  return {
    content: (CONTENTS as readonly unknown[]).includes(r.content) ? (r.content as Content) : DEFAULT_SETTINGS.content,
    length: (LENGTHS as readonly number[]).includes(length) ? (length as ItemLength) : DEFAULT_SETTINGS.length,
    durationSec: (DURATIONS as readonly number[]).includes(duration) ? duration : DEFAULT_SETTINGS.durationSec,
  };
}

export function describeSettings(s: TwinWordsSettings): string {
  return `${s.durationSec} s · ${s.content} · ${s.length} characters`;
}
