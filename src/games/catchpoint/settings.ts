/** The track is a fixed 400 × 140 space, scaled to fit the screen. */
export const TRACK_W = 400;
export const TRACK_H = 140;

export const COVERS = [
  { id: 'short', label: 'Short', hint: 'The ball is hidden for a short stretch before the line' },
  { id: 'long', label: 'Long', hint: 'The ball is hidden for a long stretch: harder to time' },
] as const;
export type CoverId = (typeof COVERS)[number]['id'];

export const TRIAL_COUNTS = [10, 20, 30] as const;

export interface CatchPointSettings {
  cover: CoverId;
  /** From level 2, the ball speeds up or slows down slightly while it is visible. */
  speedChanges: boolean;
  trials: number;
}

export const DEFAULT_SETTINGS: CatchPointSettings = {
  cover: 'short',
  speedChanges: true,
  trials: 20,
};

export function normalizeSettings(raw: unknown): CatchPointSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<CatchPointSettings>;
  const trials = Number(r.trials);
  return {
    cover: COVERS.some((c) => c.id === r.cover) ? (r.cover as CoverId) : DEFAULT_SETTINGS.cover,
    speedChanges: typeof r.speedChanges === 'boolean' ? r.speedChanges : DEFAULT_SETTINGS.speedChanges,
    trials: (TRIAL_COUNTS as readonly number[]).includes(trials) ? trials : DEFAULT_SETTINGS.trials,
  };
}

export function describeSettings(s: CatchPointSettings): string {
  return `${s.cover} cover · ${s.speedChanges ? 'speed changes' : 'steady speed'} · ${s.trials} trials`;
}
