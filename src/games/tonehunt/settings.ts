export const SEQUENCE_LENGTHS = [8, 12, 16] as const;
/** Starting gap between the target and the other tones, in semitones. */
export const START_GAPS = [
  { id: 'wide', label: 'Wide', semitones: 4 },
  { id: 'medium', label: 'Medium', semitones: 2 },
  { id: 'narrow', label: 'Narrow', semitones: 1 },
] as const;
export type StartGap = (typeof START_GAPS)[number]['id'];
export const TRIAL_COUNTS = [6, 10, 15] as const;

export interface ToneHuntSettings {
  length: number;
  gap: StartGap;
  trials: number;
}

export const DEFAULT_SETTINGS: ToneHuntSettings = { length: 12, gap: 'medium', trials: 10 };

export function normalizeSettings(raw: unknown): ToneHuntSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<ToneHuntSettings>;
  const length = Number(r.length);
  const trials = Number(r.trials);
  return {
    length: (SEQUENCE_LENGTHS as readonly number[]).includes(length) ? length : DEFAULT_SETTINGS.length,
    gap: START_GAPS.some((g) => g.id === r.gap) ? (r.gap as StartGap) : DEFAULT_SETTINGS.gap,
    trials: (TRIAL_COUNTS as readonly number[]).includes(trials) ? trials : DEFAULT_SETTINGS.trials,
  };
}

export const gapSemitones = (id: StartGap) => START_GAPS.find((g) => g.id === id)?.semitones ?? 2;

export function describeSettings(s: ToneHuntSettings): string {
  return `${s.length} tones · ${s.gap} gap · ${s.trials} trials`;
}
