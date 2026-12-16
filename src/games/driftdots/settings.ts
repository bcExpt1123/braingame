export const DIRECTION_COUNTS = [4, 8] as const;
/** How long the dots move on each trial at level 1, ms. */
export const VIEW_TIMES = [2000, 1000, 500] as const;
export const TRIAL_COUNTS = [30, 50, 80] as const;

export interface DriftDotsSettings {
  directions: number;
  viewMs: number;
  trials: number;
}

export const DEFAULT_SETTINGS: DriftDotsSettings = {
  directions: 4,
  viewMs: 1000,
  trials: 50,
};

export function normalizeSettings(raw: unknown): DriftDotsSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<DriftDotsSettings>;
  const d = Number(r.directions);
  const v = Number(r.viewMs);
  const t = Number(r.trials);
  return {
    directions: (DIRECTION_COUNTS as readonly number[]).includes(d) ? d : DEFAULT_SETTINGS.directions,
    viewMs: (VIEW_TIMES as readonly number[]).includes(v) ? v : DEFAULT_SETTINGS.viewMs,
    trials: (TRIAL_COUNTS as readonly number[]).includes(t) ? t : DEFAULT_SETTINGS.trials,
  };
}

export function describeSettings(s: DriftDotsSettings): string {
  return `${s.directions} directions · ${s.viewMs} ms · ${s.trials} trials`;
}
