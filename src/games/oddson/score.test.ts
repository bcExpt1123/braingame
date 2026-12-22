import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('odds on score', () => {
  it('gives 50 per right pick plus the speed bonus', () => {
    const r = computeScore(normalizeSettings({}), { correct: 10, speedBonus: 250 });
    expect(r.parts.map((p) => p.points)).toEqual([500, 250]);
    expect(r.total).toBe(750);
    expect(r.multiplier).toBeUndefined();
  });
  it('multiplies by closeness', () => {
    expect(difficultyMultiplier(normalizeSettings({ closeness: 'easy' }))).toBe(0.8);
    expect(computeScore(normalizeSettings({ closeness: 'hard' }), { correct: 10, speedBonus: 0 }).total).toBe(650);
  });
  it('reads finish stats and states the multiplier', () => {
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { correct: 2, speedBonus: 30, traps: '1/5' } }).total).toBe(130);
    expect(scoringRules(normalizeSettings({ closeness: 'hard' })).join(' ')).toContain('this round: ×1.3');
  });
});
