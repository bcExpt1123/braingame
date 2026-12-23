/** Round length, seconds. */
export const DURATIONS = [45, 60, 90] as const;
/** How many different pictures can be dealt. */
export const PICTURE_COUNTS = [4, 6, 8] as const;
/** How many different colors can be dealt. */
export const COLOR_COUNTS = [4, 5, 6] as const;
export type PictureCount = (typeof PICTURE_COUNTS)[number];
export type ColorCount = (typeof COLOR_COUNTS)[number];

/** How long each of the first two cards stays up on its own: there is nothing two back to compare yet. */
export const INTRO_MS = 1400;
/** Blank gap between cards. Answers in the gap are ignored. */
export const GAP_MS = 150;

export interface MatchBackOverdriveSettings {
  durationSec: number;
  pictures: PictureCount;
  colors: ColorCount;
}

export const DEFAULT_SETTINGS: MatchBackOverdriveSettings = { durationSec: 60, pictures: 6, colors: 5 };

export function normalizeSettings(raw: unknown): MatchBackOverdriveSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<MatchBackOverdriveSettings>;
  const d = Number(r.durationSec);
  const p = Number(r.pictures);
  const c = Number(r.colors);
  return {
    durationSec: (DURATIONS as readonly number[]).includes(d) ? d : DEFAULT_SETTINGS.durationSec,
    pictures: (PICTURE_COUNTS as readonly number[]).includes(p) ? (p as PictureCount) : DEFAULT_SETTINGS.pictures,
    colors: (COLOR_COUNTS as readonly number[]).includes(c) ? (c as ColorCount) : DEFAULT_SETTINGS.colors,
  };
}

export function describeSettings(s: MatchBackOverdriveSettings): string {
  return `${s.durationSec} s · ${s.pictures} pictures · ${s.colors} colors`;
}
