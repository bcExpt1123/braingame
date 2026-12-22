import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('score', () => {
  const base = normalizeSettings({});
  it('adds presses and holds, subtracts presses on the target', () => {
    const b = computeScore(base, { hits: 60, held: 8, slips: 2 });
    expect(b.total).toBe(60 * 10 + 8 * 30 - 2 * 50);
  });
  it('penalizes a slip more than a correct response earns', () => {
    expect(computeScore(base, { hits: 1, held: 0, slips: 1 }).total).toBe(0);
  });
  it('applies the difficulty multiplier', () => {
    const hard = normalizeSettings({ frequency: 'rare', variability: 'wild' });
    expect(difficultyMultiplier(hard)).toBe(1.32);
    expect(computeScore(hard, { hits: 10, held: 0, slips: 0 }).total).toBe(132);
    expect(difficultyMultiplier(normalizeSettings({ frequency: 'often', variability: 'steady' }))).toBe(0.72);
  });
  it('reads stats from the outcome', () => {
    expect(score(base, { result: 'won', durationMs: 1000, stats: { hits: 5, held: 1, slips: 0 } }).total).toBe(80);
    expect(scoringRules(base).length).toBeGreaterThan(2);
  });
});
