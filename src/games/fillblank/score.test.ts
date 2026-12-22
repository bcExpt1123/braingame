import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('fill the blank score', () => {
  it('gives 50 per right answer plus the speed bonus', () => {
    const r = computeScore(normalizeSettings({}), { correct: 12, speedBonus: 330 });
    expect(r.parts.map((p) => p.points)).toEqual([600, 330]);
    expect(r.total).toBe(930);
    expect(r.multiplier).toBeUndefined();
  });
  it('multiplies by level', () => {
    expect(computeScore(normalizeSettings({ level: 'hard' }), { correct: 10, speedBonus: 0 }).total).toBe(650);
    expect(computeScore(normalizeSettings({ level: 'easy' }), { correct: 10, speedBonus: 0 }).total).toBe(400);
    expect(computeScore(normalizeSettings({ level: 'mixed' }), { correct: 10, speedBonus: 0 }).total).toBe(550);
  });
  it('reads finish stats and states the multiplier', () => {
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { correct: 3, speedBonus: 20 } }).total).toBe(170);
    expect(scoringRules(normalizeSettings({ level: 'hard' })).join(' ')).toContain('this round: ×1.3');
  });
});
