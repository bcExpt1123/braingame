export const TRIAL_COUNTS = [20, 30, 40] as const;
/** Share of cards whose printed word names the other dimension, percent. */
export const CONFLICT_RATES = [0, 25, 50, 75] as const;
/** Time to answer once the card is up, seconds. */
export const TIME_LIMITS = [2, 3, 5] as const;

export interface SoundSightSettings {
  trials: number;
  conflictPct: number;
  limitS: number;
}

export const DEFAULT_SETTINGS: SoundSightSettings = { trials: 30, conflictPct: 50, limitS: 3 };

export function normalizeSettings(raw: unknown): SoundSightSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof SoundSightSettings, unknown>>;
  const pick = <T extends number>(list: readonly T[], v: unknown, d: T): T => ((list as readonly number[]).includes(Number(v)) ? (Number(v) as T) : d);
  return {
    trials: pick(TRIAL_COUNTS, r.trials, DEFAULT_SETTINGS.trials),
    conflictPct: pick(CONFLICT_RATES, r.conflictPct, DEFAULT_SETTINGS.conflictPct),
    limitS: pick(TIME_LIMITS, r.limitS, DEFAULT_SETTINGS.limitS),
  };
}

export function describeSettings(s: SoundSightSettings): string {
  return `${s.trials} cards · ${s.conflictPct}% conflict · ${s.limitS} s`;
}
