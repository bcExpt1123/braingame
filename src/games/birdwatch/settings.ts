export const BIRD_COUNTS = [8, 12, 16, 24] as const;
export const START_FLASHES = [600, 400, 250] as const;
export const TRIAL_COUNTS = [15, 20, 30] as const;

export interface BirdWatchSettings {
  birds: number;
  /** Flash time of the first trial, ms. */
  startMs: number;
  trials: number;
}

export const DEFAULT_SETTINGS: BirdWatchSettings = { birds: 12, startMs: 400, trials: 20 };

const pick = <T extends number>(list: readonly T[], v: unknown, d: T): T => ((list as readonly number[]).includes(Number(v)) ? (Number(v) as T) : d);

export function normalizeSettings(raw: unknown): BirdWatchSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<BirdWatchSettings>;
  return {
    birds: pick(BIRD_COUNTS, r.birds, DEFAULT_SETTINGS.birds),
    startMs: pick(START_FLASHES, r.startMs, DEFAULT_SETTINGS.startMs),
    trials: pick(TRIAL_COUNTS, r.trials, DEFAULT_SETTINGS.trials),
  };
}

export function describeSettings(s: BirdWatchSettings): string {
  return `${s.birds} birds · start ${s.startMs} ms · ${s.trials} trials`;
}
