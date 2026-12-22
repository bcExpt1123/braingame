export const PATCH_COUNTS = [4, 5, 6, 8] as const;
/** How long the dots move on each trial, ms. */
export const VIEW_TIMES = [1000, 600, 400, 200] as const;
/** Starting distance: an index into the distance steps. */
export const START_DISTANCES: { index: number; label: string }[] = [
  { index: 0, label: 'Near' },
  { index: 2, label: 'Middle' },
  { index: 4, label: 'Far' },
];
export const TRIAL_COUNTS = [20, 30, 40] as const;

export interface EdgeMotionSettings {
  patches: number;
  viewMs: number;
  startDistance: number;
  trials: number;
}

export const DEFAULT_SETTINGS: EdgeMotionSettings = { patches: 6, viewMs: 600, startDistance: 0, trials: 30 };

export function normalizeSettings(raw: unknown): EdgeMotionSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const p = Number(r.patches);
  const v = Number(r.viewMs);
  const d = Number(r.startDistance);
  const t = Number(r.trials);
  return {
    patches: (PATCH_COUNTS as readonly number[]).includes(p) ? p : DEFAULT_SETTINGS.patches,
    viewMs: (VIEW_TIMES as readonly number[]).includes(v) ? v : DEFAULT_SETTINGS.viewMs,
    startDistance: START_DISTANCES.some((s) => s.index === d) ? d : DEFAULT_SETTINGS.startDistance,
    trials: (TRIAL_COUNTS as readonly number[]).includes(t) ? t : DEFAULT_SETTINGS.trials,
  };
}

export const distanceLabel = (index: number) => START_DISTANCES.find((s) => s.index === index)?.label ?? 'Near';

export function describeSettings(s: EdgeMotionSettings): string {
  return `${s.patches} patches · ${s.viewMs} ms · ${distanceLabel(s.startDistance).toLowerCase()} · ${s.trials} trials`;
}
