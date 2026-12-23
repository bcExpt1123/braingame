import { describe, expect, it } from 'vitest';
import { computeScore, speedBonus } from './score';
import { normalizeSettings } from './settings';

describe('sound & sight score', () => {
  it('gives a speed bonus that runs out at the limit', () => {
    expect(speedBonus(0, 3)).toBe(10);
    expect(speedBonus(1500, 3)).toBe(5);
    expect(speedBonus(4000, 3)).toBe(0);
  });
  it('adds right answers and bonus, takes errors, then the conflict multiplier', () => {
    const r = computeScore(normalizeSettings({ conflictPct: 25 }), { right: 10, speedBonus: 40, wrong: 2, timeouts: 1 });
    expect(r.parts.map((p) => p.points)).toEqual([200, 40, -30]);
    expect(r.total).toBe(210);
    expect(computeScore(normalizeSettings({ conflictPct: 50 }), { right: 10, speedBonus: 0, wrong: 0, timeouts: 0 }).total).toBe(230);
  });
});
