export const TRIAL_COUNTS = [30, 45, 60] as const;

/** How many cards each rule lasts, picked at random in the range. */
export const SWITCHES = [
  { id: 'often', label: 'Often', min: 3, max: 5 },
  { id: 'sometimes', label: 'Sometimes', min: 5, max: 8 },
  { id: 'rarely', label: 'Rarely', min: 8, max: 12 },
] as const;
export type SwitchId = (typeof SWITCHES)[number]['id'];

/** Which card features a rule can be about. Cards always vary in all three. */
export const FEATURE_SETS = [
  { id: 'color', label: 'Color', features: ['color'] },
  { id: 'color-shape', label: 'Color + shape', features: ['color', 'shape'] },
  { id: 'all', label: 'Color, shape + fill', features: ['color', 'shape', 'fill'] },
] as const;
export type FeatureSetId = (typeof FEATURE_SETS)[number]['id'];

/** How long each card stays up and can be pressed. */
export const SPEEDS = [
  { id: 'slow', label: 'Slow', windowMs: 1600 },
  { id: 'normal', label: 'Normal', windowMs: 1200 },
  { id: 'fast', label: 'Fast', windowMs: 850 },
] as const;
export type SpeedId = (typeof SPEEDS)[number]['id'];

/** Blank gap before each card, random in this range. */
export const GAP_MIN_MS = 400;
export const GAP_MAX_MS = 800;
/** Pause that shows a new rule before its first card. */
export const RULE_MS = 1600;

export interface CardRulesSettings {
  trials: number;
  switchEvery: SwitchId;
  features: FeatureSetId;
  speed: SpeedId;
}

export const DEFAULT_SETTINGS: CardRulesSettings = { trials: 45, switchEvery: 'sometimes', features: 'color-shape', speed: 'normal' };

export function normalizeSettings(raw: unknown): CardRulesSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<CardRulesSettings>;
  const trials = Number(r.trials);
  return {
    trials: (TRIAL_COUNTS as readonly number[]).includes(trials) ? trials : DEFAULT_SETTINGS.trials,
    switchEvery: SWITCHES.some((s) => s.id === r.switchEvery) ? (r.switchEvery as SwitchId) : DEFAULT_SETTINGS.switchEvery,
    features: FEATURE_SETS.some((s) => s.id === r.features) ? (r.features as FeatureSetId) : DEFAULT_SETTINGS.features,
    speed: SPEEDS.some((s) => s.id === r.speed) ? (r.speed as SpeedId) : DEFAULT_SETTINGS.speed,
  };
}

export const switchOf = (id: SwitchId) => SWITCHES.find((s) => s.id === id) ?? SWITCHES[1];
export const featureSetOf = (id: FeatureSetId) => FEATURE_SETS.find((s) => s.id === id) ?? FEATURE_SETS[1];
export const speedOf = (id: SpeedId) => SPEEDS.find((s) => s.id === id) ?? SPEEDS[1];

export function describeSettings(s: CardRulesSettings): string {
  return `${s.trials} cards · rule changes ${switchOf(s.switchEvery).label.toLowerCase()} · ${featureSetOf(s.features).label.toLowerCase()} · ${speedOf(s.speed).label.toLowerCase()}`;
}
