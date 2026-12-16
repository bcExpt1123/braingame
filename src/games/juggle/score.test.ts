import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, pointsPerNumber, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({}); // 5 balls, 6 s, forward → ×1

describe('juggle numbers score', () => {
  it('gives 5 × balls per number in place', () => {
    expect(pointsPerNumber(base)).toBe(25);
    expect(pointsPerNumber(normalizeSettings({ balls: 8 }))).toBe(40);
    const r = computeScore(base, { correct: 30 });
    expect(r.parts.map((p) => p.points)).toEqual([750]);
    expect(r.total).toBe(750);
    expect(r.multiplier).toBeUndefined();
  });
  it('multiplies for reverse order and juggle time', () => {
    expect(difficultyMultiplier(normalizeSettings({ order: 'reverse' }))).toBe(1.25);
    expect(difficultyMultiplier(normalizeSettings({ juggleSec: 3 }))).toBe(0.9);
    expect(difficultyMultiplier(normalizeSettings({ juggleSec: 10, order: 'reverse' }))).toBe(1.44);
    expect(computeScore(normalizeSettings({ balls: 3, juggleSec: 10, order: 'reverse' }), { correct: 24 }).total).toBe(518);
  });
  it('reads finish stats and is zero with nothing right', () => {
    expect(score(base, { result: 'won', durationMs: 1, stats: { correct: 12, total: 40 } }).total).toBe(300);
    expect(score(base, { result: 'won', durationMs: 1, stats: {} }).total).toBe(0);
  });
  it('states this game’s multiplier in the rules', () => {
    expect(scoringRules(normalizeSettings({ order: 'reverse' })).join(' ')).toContain('this game: ×1.25');
  });
});
