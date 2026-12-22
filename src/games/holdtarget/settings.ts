export const TRIAL_COUNTS = [40, 80, 120] as const;

/** How often the target shows up. Rarer targets build a stronger habit to press, so holding back gets harder. */
export const FREQUENCIES = [
  { id: 'rare', label: 'Rare', pct: 8 },
  { id: 'some', label: 'Sometimes', pct: 12 },
  { id: 'often', label: 'Often', pct: 20 },
] as const;
export type Frequency = (typeof FREQUENCIES)[number]['id'];

/** Range of trial lengths (image + blank), ms. Wider ranges break the rhythm, so pressing on autopilot fails. */
export const VARIABILITIES = [
  { id: 'steady', label: 'Steady', minMs: 1150, maxMs: 1150 },
  { id: 'uneven', label: 'Uneven', minMs: 800, maxMs: 1500 },
  { id: 'wild', label: 'Wild', minMs: 500, maxMs: 1800 },
] as const;
export type Variability = (typeof VARIABILITIES)[number]['id'];

export interface HoldTargetSettings {
  trials: number;
  frequency: Frequency;
  variability: Variability;
}

export const DEFAULT_SETTINGS: HoldTargetSettings = { trials: 80, frequency: 'some', variability: 'uneven' };

export function normalizeSettings(raw: unknown): HoldTargetSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<HoldTargetSettings>;
  const trials = Number(r.trials);
  return {
    trials: (TRIAL_COUNTS as readonly number[]).includes(trials) ? trials : DEFAULT_SETTINGS.trials,
    frequency: FREQUENCIES.some((f) => f.id === r.frequency) ? (r.frequency as Frequency) : DEFAULT_SETTINGS.frequency,
    variability: VARIABILITIES.some((v) => v.id === r.variability) ? (r.variability as Variability) : DEFAULT_SETTINGS.variability,
  };
}

export const frequencyOf = (id: Frequency) => FREQUENCIES.find((f) => f.id === id) ?? FREQUENCIES[1];
export const variabilityOf = (id: Variability) => VARIABILITIES.find((v) => v.id === id) ?? VARIABILITIES[1];

export function describeSettings(s: HoldTargetSettings): string {
  return `${s.trials} trials · ${frequencyOf(s.frequency).label.toLowerCase()} target · ${s.variability} timing`;
}
