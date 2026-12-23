export const TRIAL_COUNTS = [24, 40, 60] as const;
export const SWITCH_RATES = ['rare', 'sometimes', 'often'] as const;
export type SwitchRate = (typeof SWITCH_RATES)[number];
/** Chance that the color (and so the task) changes from one trial to the next. */
export const SWITCH_CHANCE: Record<SwitchRate, number> = { rare: 0.2, sometimes: 0.35, often: 0.5 };
export const SPEEDS = ['slow', 'medium', 'fast'] as const;
export type Speed = (typeof SPEEDS)[number];
/** Drift speed, field widths per second. */
export const DRIFT: Record<Speed, number> = { slow: 0.12, medium: 0.22, fast: 0.35 };
export const SPEED_MULT: Record<Speed, number> = { slow: 0.9, medium: 1, fast: 1.15 };

export interface PointDriftSettings {
  trials: number;
  switchRate: SwitchRate;
  speed: Speed;
}

export const DEFAULT_SETTINGS: PointDriftSettings = { trials: 40, switchRate: 'sometimes', speed: 'medium' };

export function normalizeSettings(raw: unknown): PointDriftSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof PointDriftSettings, unknown>>;
  const trials = Number(r.trials);
  return {
    trials: (TRIAL_COUNTS as readonly number[]).includes(trials) ? trials : DEFAULT_SETTINGS.trials,
    switchRate: SWITCH_RATES.find((s) => s === r.switchRate) ?? DEFAULT_SETTINGS.switchRate,
    speed: SPEEDS.find((s) => s === r.speed) ?? DEFAULT_SETTINGS.speed,
  };
}

export function describeSettings(s: PointDriftSettings): string {
  return `${s.trials} trials · ${s.switchRate} switches · ${s.speed}`;
}
