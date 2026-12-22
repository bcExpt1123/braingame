import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('score', () => {
  it('adds fits and speed bonus, subtracts wrong picks', () => {
    expect(computeScore(normalizeSettings({}), { correct: 10, wrong: 2, speedBonus: 120 }).total).toBe(500 + 120 - 50);
  });
  it('applies the piece-size multiplier and never goes below 0', () => {
    expect(computeScore(normalizeSettings({ size: 6 }), { correct: 2, wrong: 0, speedBonus: 0 }).total).toBe(150);
    expect(computeScore(normalizeSettings({ size: 3 }), { correct: 2, wrong: 0, speedBonus: 0 }).total).toBe(70);
    expect(computeScore(normalizeSettings({}), { correct: 0, wrong: 5, speedBonus: 0 }).total).toBe(0);
  });
  it('reads stats from the outcome', () => {
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { correct: 1, wrong: 1, speedBonus: 10 } }).total).toBe(35);
    expect(scoringRules(normalizeSettings({ flips: true })).at(-1)).toContain('mirror image fits');
  });
});
