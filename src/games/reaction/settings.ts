export const MODES = [
  { id: 'simple', label: 'Simple', hint: 'One light: press as soon as it comes on' },
  { id: 'choice', label: 'Choice', hint: 'Several lights: press the key for the one that comes on' },
] as const;
export type Mode = (typeof MODES)[number]['id'];

export const CHOICE_COUNTS = [2, 3, 4] as const;
export type ChoiceCount = (typeof CHOICE_COUNTS)[number];

export const TRIAL_COUNTS = [10, 20, 40] as const;

/** Keys for each light, left to right, by number of lights. Digits 1–4 work too. */
export const CHOICE_KEYS: Record<ChoiceCount, string[]> = {
  2: ['F', 'J'],
  3: ['F', 'J', 'K'],
  4: ['D', 'F', 'J', 'K'],
};

/** Shortest wait before the light comes on. */
export const FOREPERIOD_MIN_MS = 1000;
/** Longest wait. */
export const FOREPERIOD_MAX_MS = 4000;
/** Mean of the random part of the wait (see buildTrials). */
export const FOREPERIOD_MEAN_EXTRA_MS = 1000;
/** No press within this time after the light comes on is a miss. */
export const RESPONSE_WINDOW_MS = 1500;
/** A press faster than this can't be a reaction to the light: it was a guess, so it counts as a false start. */
export const ANTICIPATION_MS = 100;

export interface ReactionSettings {
  mode: Mode;
  choices: ChoiceCount;
  trials: number;
}

export const DEFAULT_SETTINGS: ReactionSettings = {
  mode: 'simple',
  choices: 2,
  trials: 20,
};

export function normalizeSettings(raw: unknown): ReactionSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<ReactionSettings>;
  const trials = Number(r.trials);
  const choices = Number(r.choices);
  return {
    mode: MODES.some((m) => m.id === r.mode) ? (r.mode as Mode) : DEFAULT_SETTINGS.mode,
    choices: (CHOICE_COUNTS as readonly number[]).includes(choices) ? (choices as ChoiceCount) : DEFAULT_SETTINGS.choices,
    trials: (TRIAL_COUNTS as readonly number[]).includes(trials) ? trials : DEFAULT_SETTINGS.trials,
  };
}

/** Number of lights on the board: 1 in simple mode. */
export function lightCount(s: ReactionSettings): number {
  return s.mode === 'simple' ? 1 : s.choices;
}

export function describeSettings(s: ReactionSettings): string {
  return `${s.mode === 'simple' ? 'simple' : `${s.choices} lights`} · ${s.trials} trials`;
}
