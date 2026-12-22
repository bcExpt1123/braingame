import { describe, expect, it } from 'vitest';
import { computeScore, difficulty, score, speedBonus } from './score';
import { normalizeSettings } from './settings';

describe('odd feature score', () => {
  it('gives a speed bonus that runs out with the board time', () => {
    expect(speedBonus(0, 20)).toBe(20);
    expect(speedBonus(10000, 20)).toBe(10);
    expect(speedBonus(25000, 20)).toBe(0);
  });
  it('scales with board size and features', () => {
    expect(difficulty({ count: 11, features: 3 })).toBe(1);
    expect(difficulty({ count: 23, features: 4 })).toBe(2.79);
    expect(difficulty({ count: 7, features: 2 })).toBe(0.42);
  });
  it('adds finds and bonus, takes wrong taps', () => {
    const r = computeScore(normalizeSettings({}), { found: 10, speedBonus: 120, wrongTaps: 3 });
    expect(r.parts.map((p) => p.points)).toEqual([200, 120, -30]);
    expect(r.total).toBe(290);
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { found: 1, speedBonus: 5, wrongTaps: 0, medianMs: '—' } }).total).toBe(25);
  });
});
