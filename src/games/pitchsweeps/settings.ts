export const START_LENGTHS = [300, 150, 80] as const;
/** One-octave frequency bands for the sweeps. */
export const BANDS = [
  { id: 'low', label: 'Low', lowHz: 400, highHz: 800 },
  { id: 'middle', label: 'Middle', lowHz: 700, highHz: 1400 },
  { id: 'high', label: 'High', lowHz: 1200, highHz: 2400 },
] as const;
export type Band = (typeof BANDS)[number]['id'];
export const TRIAL_COUNTS = [20, 30, 40] as const;

export interface PitchSweepsSettings {
  /** Sweep length of the first trial, ms. */
  startMs: number;
  band: Band;
  trials: number;
}

export const DEFAULT_SETTINGS: PitchSweepsSettings = { startMs: 150, band: 'middle', trials: 30 };

export function normalizeSettings(raw: unknown): PitchSweepsSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<PitchSweepsSettings>;
  const startMs = Number(r.startMs);
  const trials = Number(r.trials);
  return {
    startMs: (START_LENGTHS as readonly number[]).includes(startMs) ? startMs : DEFAULT_SETTINGS.startMs,
    band: BANDS.some((b) => b.id === r.band) ? (r.band as Band) : DEFAULT_SETTINGS.band,
    trials: (TRIAL_COUNTS as readonly number[]).includes(trials) ? trials : DEFAULT_SETTINGS.trials,
  };
}

export const bandOf = (id: Band) => BANDS.find((b) => b.id === id) ?? BANDS[1];

export function describeSettings(s: PitchSweepsSettings): string {
  return `start ${s.startMs} ms · ${s.band} pitch · ${s.trials} trials`;
}
