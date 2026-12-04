import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({ balls: 8, speed: 'normal', moveSec: 8 }); // ×1

describe('ball tracker score', () => {
  it('pays 5 × targets per find and 10 × targets per perfect round', () => {
    // Rounds: 3/3 (perfect), 4/2, 3/3 (perfect) → weighted found 26, weighted perfect 6.
    const r = computeScore(base, { found: 8, perfect: 2, weightedFound: 26, weightedPerfect: 6 });
    expect(r.parts.map((p) => p.points)).toEqual([130, 60]);
    expect(r.total).toBe(190);
    expect(r.multiplier).toBeUndefined();
  });
  it('multiplies for speed, ball count and move time', () => {
    expect(difficultyMultiplier(normalizeSettings({ balls: 14, speed: 'fast', moveSec: 12 }))).toBe(1.94);
    expect(difficultyMultiplier(normalizeSettings({ balls: 6, speed: 'slow', moveSec: 5 }))).toBe(0.61);
    expect(difficultyMultiplier(normalizeSettings({}))).toBe(1.1); // 10 balls
  });
  it('reads finish stats', () => {
    expect(score(base, { result: 'won', durationMs: 1, stats: { found: 3, perfect: 1, weightedFound: 9, weightedPerfect: 3 } }).total).toBe(75);
    expect(score(base, { result: 'won', durationMs: 1, stats: {} }).total).toBe(0);
  });
  it('states this game’s multiplier in the rules', () => {
    expect(scoringRules(normalizeSettings({})).join(' ')).toContain('this game: ×1.1');
  });
});
