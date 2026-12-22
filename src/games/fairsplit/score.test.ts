import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const plain = normalizeSettings({}); // some dots, normal split: ×1

describe('fair split score', () => {
  it('gives 50 per right answer plus the speed bonus', () => {
    const r = computeScore(plain, { correct: 15, speedBonus: 420 });
    expect(r.parts.map((p) => p.points)).toEqual([750, 420]);
    expect(r.total).toBe(1170);
    expect(r.multiplier).toBeUndefined();
  });
  it('multiplies for closeness and dot count', () => {
    expect(difficultyMultiplier(normalizeSettings({ closeness: 'hard', dots: 'many' }))).toBe(1.43);
    expect(difficultyMultiplier(normalizeSettings({ closeness: 'easy', dots: 'few' }))).toBe(0.72);
    expect(computeScore(normalizeSettings({ closeness: 'hard' }), { correct: 10, speedBonus: 0 }).total).toBe(650);
  });
  it('reads finish stats and states the multiplier', () => {
    expect(score(plain, { result: 'won', durationMs: 1, stats: { correct: 4, speedBonus: 60, medianRtMs: '—' } }).total).toBe(260);
    expect(score(plain, { result: 'won', durationMs: 1, stats: {} }).total).toBe(0);
    expect(scoringRules(normalizeSettings({ closeness: 'hard', dots: 'many' })).join(' ')).toContain('this round: ×1.43');
  });
});
