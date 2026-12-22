export const TRIAL_COUNTS = [24, 40, 60] as const;
export const SWITCH_RATES = ['rare', 'sometimes', 'often'] as const;
export type SwitchRate = (typeof SWITCH_RATES)[number];
/** Chance that the rule changes from one trial to the next. */
export const SWITCH_CHANCE: Record<SwitchRate, number> = { rare: 0.2, sometimes: 0.35, often: 0.5 };
/** With the cue hidden the rule must be worked out from feedback, so it holds for a run of trials instead. */
export const HIDDEN_RUN: Record<SwitchRate, [number, number]> = { rare: [8, 12], sometimes: [5, 8], often: [3, 5] };

export interface RuleSwapSettings {
  trials: number;
  switchRate: SwitchRate;
  cue: 'shown' | 'hidden';
}

export const DEFAULT_SETTINGS: RuleSwapSettings = { trials: 40, switchRate: 'sometimes', cue: 'shown' };

export function normalizeSettings(raw: unknown): RuleSwapSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof RuleSwapSettings, unknown>>;
  const trials = Number(r.trials);
  return {
    trials: (TRIAL_COUNTS as readonly number[]).includes(trials) ? trials : DEFAULT_SETTINGS.trials,
    switchRate: SWITCH_RATES.find((s) => s === r.switchRate) ?? DEFAULT_SETTINGS.switchRate,
    cue: r.cue === 'hidden' ? 'hidden' : 'shown',
  };
}

export function describeSettings(s: RuleSwapSettings): string {
  return `${s.trials} trials · ${s.switchRate} switches · cue ${s.cue}`;
}
