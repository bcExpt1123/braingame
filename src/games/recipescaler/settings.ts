export const FACTOR_SETS = ['simple', 'mixed', 'tricky'] as const;
export type FactorSet = (typeof FACTOR_SETS)[number];
export const FACTOR_MULT: Record<FactorSet, number> = { simple: 1, mixed: 1.2, tricky: 1.5 };
export const FORMATS = ['fractions', 'decimals'] as const;
export type AmountFormat = (typeof FORMATS)[number];
export const ROUND_COUNTS = [5, 8, 12] as const;

export interface RecipeScalerSettings {
  factors: FactorSet;
  format: AmountFormat;
  rounds: number;
}

export const DEFAULT_SETTINGS: RecipeScalerSettings = { factors: 'mixed', format: 'fractions', rounds: 5 };

export function normalizeSettings(raw: unknown): RecipeScalerSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof RecipeScalerSettings, unknown>>;
  const rounds = Number(r.rounds);
  return {
    factors: FACTOR_SETS.find((f) => f === r.factors) ?? DEFAULT_SETTINGS.factors,
    format: FORMATS.find((f) => f === r.format) ?? DEFAULT_SETTINGS.format,
    rounds: (ROUND_COUNTS as readonly number[]).includes(rounds) ? rounds : DEFAULT_SETTINGS.rounds,
  };
}

export function describeSettings(s: RecipeScalerSettings): string {
  return `${s.factors} factors · ${s.format} · ${s.rounds} recipes`;
}
