import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe("what's new score", () => {
  it('sums the points of right picks', () => {
    const r = computeScore(normalizeSettings({}), { correct: 10, points: 1250 });
    expect(r.total).toBe(1250);
    expect(r.multiplier).toBeUndefined();
  });
  it('multiplies by study time', () => {
    expect(computeScore(normalizeSettings({ study: 'short' }), { correct: 5, points: 400 }).total).toBe(500);
    expect(computeScore(normalizeSettings({ study: 'long' }), { correct: 5, points: 400 }).total).toBe(320);
  });
  it('reads finish stats and states the multiplier', () => {
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { correct: 2, points: 130, bestSize: 7 } }).total).toBe(130);
    expect(scoringRules(normalizeSettings({ study: 'short' })).join(' ')).toContain('this round: ×1.25');
  });
});
