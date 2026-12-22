export const LEVELS = [
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
] as const;
export type Level = (typeof LEVELS)[number]['id'];
/** Which pairs are played: one level, or all of them mixed. */
export type PairSet = Level | 'mixed';
export const PAIR_SETS: readonly { id: PairSet; label: string }[] = [...LEVELS, { id: 'mixed', label: 'Mixed' }];

export const TRIAL_COUNTS = [20, 30, 40] as const;

/** Playback speed: the rate handed to the browser's speech voice. */
export const SPEEDS = [
  { id: 'slow', label: 'Slow', rate: 0.7 },
  { id: 'normal', label: 'Normal', rate: 1 },
  { id: 'fast', label: 'Fast', rate: 1.5 },
] as const;
export type SpeedId = (typeof SPEEDS)[number]['id'];

export interface SoundAlikeSettings {
  pairs: PairSet;
  trials: number;
  speed: SpeedId;
}

export const DEFAULT_SETTINGS: SoundAlikeSettings = {
  pairs: 'mixed',
  trials: 20,
  speed: 'normal',
};

export function normalizeSettings(raw: unknown): SoundAlikeSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<SoundAlikeSettings>;
  const trials = Number(r.trials);
  return {
    pairs: PAIR_SETS.some((p) => p.id === r.pairs) ? (r.pairs as PairSet) : DEFAULT_SETTINGS.pairs,
    trials: (TRIAL_COUNTS as readonly number[]).includes(trials) ? trials : DEFAULT_SETTINGS.trials,
    speed: SPEEDS.some((s) => s.id === r.speed) ? (r.speed as SpeedId) : DEFAULT_SETTINGS.speed,
  };
}

export function speedOf(id: SpeedId) {
  return SPEEDS.find((s) => s.id === id) ?? SPEEDS[1];
}

export function describeSettings(s: SoundAlikeSettings): string {
  return `${s.pairs} pairs · ${s.trials} trials · ${s.speed} speech`;
}
