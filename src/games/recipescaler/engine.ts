import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { formatDecimal, formatFraction, frac, mul, parseAmount, sameAmount, type Frac } from './fraction';
import { RECIPES, type Kind } from './recipes';
import type { AmountFormat, FactorSet, RecipeScalerSettings } from './settings';

const F = frac;
export const FACTORS: Record<FactorSet, readonly Frac[]> = {
  simple: [F(2), F(1, 2), F(3)],
  mixed: [F(2), F(1, 2), F(3), F(3, 2), F(1, 3), F(4), F(1, 4)],
  tricky: [F(2), F(1, 2), F(3), F(3, 2), F(1, 3), F(4), F(1, 4), F(3, 4), F(2, 3), F(5, 4), F(5, 2)],
};
const SERVINGS = [2, 3, 4, 6, 8, 12];

const BASES: Record<Kind, readonly Frac[]> = {
  cup: [F(1, 4), F(1, 3), F(1, 2), F(2, 3), F(3, 4), F(1), F(5, 4), F(3, 2), F(2), F(5, 2), F(3)],
  spoon: [F(1, 4), F(1, 2), F(1), F(3, 2), F(2), F(3)],
  count: [F(1), F(2), F(3), F(4), F(5), F(6)],
  metric: [F(50), F(75), F(100), F(120), F(150), F(200), F(250), F(300), F(400), F(500)],
};

/** Can this amount be written neatly in the chosen format? */
export function neat(kind: Kind, f: Frac, format: AmountFormat): boolean {
  if (kind === 'count' || kind === 'metric') return f.d === 1 && f.n >= 1 && f.n <= (kind === 'count' ? 24 : 2000);
  if (f.n / f.d > 12) return false;
  return format === 'fractions' ? [1, 2, 3, 4, 8].includes(f.d) : 100 % f.d === 0;
}

export function formatAmount(f: Frac, format: AmountFormat): string {
  return format === 'fractions' ? formatFraction(f) : formatDecimal(f);
}

export interface Line {
  name: string;
  unit: string;
  kind: Kind;
  base: Frac;
  scaled: Frac;
}

export interface Recipe {
  name: string;
  icon: string;
  from: number;
  to: number;
  factor: Frac;
  lines: Line[];
}

/** Builds one recipe card: a factor from the set, servings that fit it, and amounts that scale neatly. */
export function makeRecipe(defIndex: number, settings: Pick<RecipeScalerSettings, 'factors' | 'format'>, rng: Rng = Math.random): Recipe {
  const def = RECIPES[defIndex];
  for (;;) {
    const factor = FACTORS[settings.factors][randomInt(FACTORS[settings.factors].length, rng)];
    const froms = SERVINGS.filter((s) => (s * factor.n) % factor.d === 0 && (s * factor.n) / factor.d <= 24);
    if (froms.length === 0) continue;
    const from = froms[randomInt(froms.length, rng)];
    const lines: Line[] = [];
    for (const ing of def.ingredients) {
      const options = BASES[ing.kind].filter((b) => neat(ing.kind, b, settings.format) && neat(ing.kind, mul(b, factor), settings.format));
      if (options.length === 0) break;
      const base = options[randomInt(options.length, rng)];
      lines.push({ ...ing, base, scaled: mul(base, factor) });
    }
    if (lines.length === def.ingredients.length) return { name: def.name, icon: def.icon, from, to: (from * factor.n) / factor.d, factor, lines };
  }
}

export function makeRecipes(settings: RecipeScalerSettings, rng: Rng = Math.random): Recipe[] {
  const order: number[] = [];
  while (order.length < settings.rounds) order.push(...shuffle(RECIPES.map((_, i) => i), rng));
  return order.slice(0, settings.rounds).map((i) => makeRecipe(i, settings, rng));
}

export interface LineResult {
  name: string;
  typed: string;
  expected: string;
  correct: boolean;
}

/** Checks every typed amount. Any way of writing the number counts ("1 1/2", "1½", "3/2", "1.5"). */
export function checkRecipe(r: Recipe, typed: readonly string[], format: AmountFormat): LineResult[] {
  return r.lines.map((l, i) => {
    const t = typed[i] ?? '';
    const v = parseAmount(t);
    return { name: l.name, typed: t.trim(), expected: formatAmount(l.scaled, format), correct: v != null && sameAmount(v, l.scaled) };
  });
}

export function factorText(f: Frac): string {
  return `×${formatFraction(f)}`;
}

export interface RecipeResult {
  n: number;
  name: string;
  factor: string;
  correct: number;
  wrong: number;
  ms: number;
}

export interface RecipeSummary {
  recipes: number;
  correct: number;
  wrong: number;
  accuracy: number;
  perfect: number;
  /** Median time per recipe, seconds (one decimal). */
  medianSec: number;
}

export function summarize(results: readonly RecipeResult[]): RecipeSummary {
  const correct = results.reduce((s, r) => s + r.correct, 0);
  const wrong = results.reduce((s, r) => s + r.wrong, 0);
  const times = results.map((r) => r.ms).sort((a, b) => a - b);
  const mid = times.length ? (times.length % 2 ? times[(times.length - 1) / 2] : (times[times.length / 2 - 1] + times[times.length / 2]) / 2) : 0;
  return {
    recipes: results.length,
    correct,
    wrong,
    accuracy: correct + wrong ? Math.round((correct / (correct + wrong)) * 100) : 0,
    perfect: results.filter((r) => r.wrong === 0).length,
    medianSec: Math.round(mid / 100) / 10,
  };
}
