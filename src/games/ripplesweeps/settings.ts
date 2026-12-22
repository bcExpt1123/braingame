export const START_DURATIONS = [400, 250, 150] as const;
export const CONTRASTS = [
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
] as const;
export type Contrast = (typeof CONTRASTS)[number]['id'];
export const TRIAL_COUNTS = [20, 30, 40] as const;

export interface RippleSweepsSettings {
  /** How long each ring pattern moves in the first trial, ms. */
  startMs: number;
  contrast: Contrast;
  trials: number;
}

export const DEFAULT_SETTINGS: RippleSweepsSettings = { startMs: 250, contrast: 'high', trials: 30 };

export function normalizeSettings(raw: unknown): RippleSweepsSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<RippleSweepsSettings>;
  const startMs = Number(r.startMs);
  const trials = Number(r.trials);
  return {
    startMs: (START_DURATIONS as readonly number[]).includes(startMs) ? startMs : DEFAULT_SETTINGS.startMs,
    contrast: CONTRASTS.some((c) => c.id === r.contrast) ? (r.contrast as Contrast) : DEFAULT_SETTINGS.contrast,
    trials: (TRIAL_COUNTS as readonly number[]).includes(trials) ? trials : DEFAULT_SETTINGS.trials,
  };
}

export function describeSettings(s: RippleSweepsSettings): string {
  return `start ${s.startMs} ms · ${s.contrast} contrast · ${s.trials} trials`;
}
