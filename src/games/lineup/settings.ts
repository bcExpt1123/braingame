/** How long the lines stay up: 0 = until you answer. */
export const DISPLAY_TIMES = [0, 500, 200] as const;
export const TRIAL_COUNTS = [40, 60, 80] as const;

export interface LineUpSettings {
  displayMs: number;
  trials: number;
}

export const DEFAULT_SETTINGS: LineUpSettings = {
  displayMs: 0,
  trials: 60,
};

export function normalizeSettings(raw: unknown): LineUpSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<LineUpSettings>;
  const d = Number(r.displayMs);
  const t = Number(r.trials);
  return {
    displayMs: (DISPLAY_TIMES as readonly number[]).includes(d) ? d : DEFAULT_SETTINGS.displayMs,
    trials: (TRIAL_COUNTS as readonly number[]).includes(t) ? t : DEFAULT_SETTINGS.trials,
  };
}

export const displayLabel = (ms: number) => (ms ? `${ms} ms` : 'Unlimited');

export function describeSettings(s: LineUpSettings): string {
  return `${s.displayMs ? `${s.displayMs} ms` : 'unlimited'} · ${s.trials} trials`;
}
