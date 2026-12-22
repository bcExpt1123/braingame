import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('synonym pick score', () => {
  it('gives 50 per right answer plus the speed bonus, minus 20 per wrong answer', () => {
    const r = computeScore(normalizeSettings({}), { correct: 12, wrong: 3, speedBonus: 300 });
    expect(r.parts.map((p) => p.points)).toEqual([600, 300, -60]);
    expect(r.total).toBe(840);
    expect(r.multiplier).toBeUndefined();
  });
  it('multiplies by the number of options and never goes below zero', () => {
    expect(difficultyMultiplier(normalizeSettings({ options: 3 }))).toBe(0.9);
    expect(computeScore(normalizeSettings({ options: 5 }), { correct: 10, wrong: 0, speedBonus: 0 }).total).toBe(575);
    expect(computeScore(normalizeSettings({}), { correct: 0, wrong: 5, speedBonus: 0 }).total).toBe(0);
  });
  it('reads finish stats and states the multiplier', () => {
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { correct: 3, wrong: 1, speedBonus: 20 } }).total).toBe(150);
    expect(scoringRules(normalizeSettings({ options: 5 })).join(' ')).toContain('this round: ×1.15');
  });
});
