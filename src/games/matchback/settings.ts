/** Round length, seconds. */
export const DURATIONS = [45, 60, 90] as const;

/** How many different card faces can be dealt. */
export const SET_SIZES = [4, 6, 8] as const;
export type SetSize = (typeof SET_SIZES)[number];

/** How long each of the first two cards stays up on its own: there is nothing two back to compare yet. */
export const INTRO_MS = 1300;
/** Blank gap between cards, so a repeat is seen as a new card. Answers in the gap are ignored. */
export const GAP_MS = 150;

export interface MatchBackSettings {
  durationSec: number;
  setSize: SetSize;
}

export const DEFAULT_SETTINGS: MatchBackSettings = {
  durationSec: 60,
  setSize: 6,
};

export function normalizeSettings(raw: unknown): MatchBackSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<MatchBackSettings>;
  const duration = Number(r.durationSec);
  const size = Number(r.setSize);
  return {
    durationSec: (DURATIONS as readonly number[]).includes(duration) ? duration : DEFAULT_SETTINGS.durationSec,
    setSize: (SET_SIZES as readonly number[]).includes(size) ? (size as SetSize) : DEFAULT_SETTINGS.setSize,
  };
}

export function describeSettings(s: MatchBackSettings): string {
  return `${s.durationSec} s · ${s.setSize} cards`;
}
