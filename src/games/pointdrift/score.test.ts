import { describe, expect, it } from 'vitest';
import { computeScore, score, speedBonus } from './score';
import { normalizeSettings } from './settings';

describe('point or drift score', () => {
  it('gives a speed bonus from 10 down to 0', () => {
    expect(speedBonus(500)).toBe(10);
    expect(speedBonus(1300)).toBe(5);
    expect(speedBonus(2200)).toBe(0);
  });
  it('adds extra for right answers after a switch, and scales by speed', () => {
    const r = computeScore(normalizeSettings({}), { correct: 30, switchCorrect: 8, speedBonus: 150 });
    expect(r.parts.map((p) => p.points)).toEqual([600, 150, 80]);
    expect(r.total).toBe(830);
    expect(computeScore(normalizeSettings({ speed: 'fast' }), { correct: 10, switchCorrect: 0, speedBonus: 0 }).total).toBe(230);
  });
  it('reads finish stats', () => {
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { correct: 2, switchCorrect: 1, speedBonus: 7 } }).total).toBe(57);
  });
});
