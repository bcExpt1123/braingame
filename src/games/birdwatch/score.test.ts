import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('score', () => {
  it('sums spot points and applies the flock multiplier', () => {
    expect(computeScore(normalizeSettings({}), { correct: 3, points: 70 }).total).toBe(70);
    expect(computeScore(normalizeSettings({ birds: 24 }), { correct: 3, points: 70 }).total).toBe(91);
    expect(computeScore(normalizeSettings({ birds: 8 }), { correct: 3, points: 70 }).total).toBe(56);
  });
  it('reads stats from the outcome', () => {
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { correct: 2, points: 50 } }).total).toBe(50);
    expect(scoringRules(normalizeSettings({}))).toHaveLength(3);
  });
});
