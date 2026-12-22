import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const plain = normalizeSettings({ windows: 20, blankMs: 200 }); // ×1

describe('tower watch score', () => {
  it('gives 50 per find plus the speed bonus, minus 20 per wrong tap', () => {
    const r = computeScore(plain, { found: 12, speedBonus: 300, wrongTaps: 4 });
    expect(r.parts.map((p) => p.points)).toEqual([600, 300, -80]);
    expect(r.total).toBe(820);
    expect(r.multiplier).toBeUndefined();
  });
  it('multiplies for windows and blank length', () => {
    expect(difficultyMultiplier(normalizeSettings({})) ).toBe(1.1);
    expect(difficultyMultiplier(normalizeSettings({ windows: 30, blankMs: 1000 }))).toBe(1.5);
    expect(difficultyMultiplier(normalizeSettings({ windows: 12, blankMs: 200 }))).toBe(0.8);
  });
  it('reads finish stats and states the multiplier', () => {
    expect(score(plain, { result: 'won', durationMs: 1, stats: { found: 2, speedBonus: 40, wrongTaps: 1 } }).total).toBe(120);
    expect(scoringRules(normalizeSettings({ windows: 30, blankMs: 1000 })).join(' ')).toContain('this round: ×1.5');
  });
});
