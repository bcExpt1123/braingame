import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { checkRecipe, FACTORS, formatAmount, makeRecipe, makeRecipes, neat, summarize } from './engine';
import { formatDecimal, formatFraction, frac, mul, parseAmount, sameAmount } from './fraction';
import { RECIPES } from './recipes';
import { describeSettings, FACTOR_SETS, FORMATS, normalizeSettings } from './settings';

describe('fractions', () => {
  it('formats and reads amounts', () => {
    expect(formatFraction(frac(3, 2))).toBe('1 ½');
    expect(formatFraction(frac(2, 3))).toBe('⅔');
    expect(formatFraction(frac(5, 8))).toBe('⅝');
    expect(formatFraction(frac(4))).toBe('4');
    expect(formatDecimal(frac(3, 4))).toBe('0.75');
    for (const t of ['1 1/2', '1½', '3/2', '1.5', '1,5', ' 1  1/2 ']) expect(parseAmount(t), t).toBe(1.5);
    expect(parseAmount('.25')).toBe(0.25);
    for (const t of ['', 'abc', '1/0', '1 /2x']) expect(parseAmount(t), t).toBeNull();
  });
  it('compares to a thousandth', () => {
    expect(sameAmount(0.333, frac(1, 3))).toBe(true);
    expect(sameAmount(0.33, frac(1, 3))).toBe(false);
    expect(sameAmount(1.5, frac(3, 2))).toBe(true);
    expect(mul(frac(3, 4), frac(2, 3))).toEqual(frac(1, 2));
  });
});

describe('recipes', () => {
  it('scale every amount neatly with a factor from the set and whole servings', () => {
    for (const factors of FACTOR_SETS)
      for (const format of FORMATS) {
        const rng = seededRng(factors.length * 10 + format.length);
        for (let i = 0; i < RECIPES.length * 4; i++) {
          const r = makeRecipe(i % RECIPES.length, { factors, format }, rng);
          expect(FACTORS[factors]).toContainEqual(r.factor);
          expect(Number.isInteger(r.from) && Number.isInteger(r.to)).toBe(true);
          expect(r.to * r.factor.d).toBe(r.from * r.factor.n);
          expect(r.to).not.toBe(r.from);
          for (const l of r.lines) {
            expect(l.scaled).toEqual(mul(l.base, r.factor));
            expect(neat(l.kind, l.base, format)).toBe(true);
            expect(neat(l.kind, l.scaled, format)).toBe(true);
            if (l.kind === 'count') expect(l.scaled.d).toBe(1);
            if (format === 'decimals') expect(formatAmount(l.scaled, format)).toMatch(/^\d+(\.\d{1,2})?$/);
          }
        }
      }
  });
  it('deals each recipe once before repeating', () => {
    const rs = makeRecipes(normalizeSettings({ rounds: 12 }), seededRng(1));
    expect(new Set(rs.map((r) => r.name)).size).toBe(12);
  });
  it('checks typed amounts in any form', () => {
    const r = makeRecipe(0, { factors: 'simple', format: 'fractions' }, seededRng(4));
    const right = r.lines.map((l) => String(l.scaled.n / l.scaled.d));
    expect(checkRecipe(r, right, 'fractions').every((x) => x.correct)).toBe(true);
    const res = checkRecipe(r, ['', ...right.slice(1)], 'fractions');
    expect(res[0]).toMatchObject({ correct: false, typed: '', expected: formatFraction(r.lines[0].scaled) });
  });
});

describe('summarize', () => {
  it('totals the recipes', () => {
    expect(
      summarize([
        { n: 1, name: 'a', factor: '×2', correct: 4, wrong: 0, ms: 20000 },
        { n: 2, name: 'b', factor: '×½', correct: 3, wrong: 2, ms: 30000 },
        { n: 3, name: 'c', factor: '×3', correct: 5, wrong: 0, ms: 25000 },
      ]),
    ).toEqual({ recipes: 3, correct: 12, wrong: 2, accuracy: 86, perfect: 2, medianSec: 25 });
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ factors: 'x', format: 'decimals', rounds: '12' })).toEqual({ factors: 'mixed', format: 'decimals', rounds: 12 });
    expect(describeSettings(normalizeSettings(null))).toBe('mixed factors · fractions · 5 recipes');
  });
});
