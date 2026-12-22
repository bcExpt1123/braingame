import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('score', () => {
  it('sums the per-answer points times the contrast multiplier', () => {
    expect(computeScore(normalizeSettings({}), { correct: 3, points: 100 }).total).toBe(100);
    expect(computeScore(normalizeSettings({ contrast: 'low' }), { correct: 3, points: 100 }).total).toBe(130);
    expect(score(normalizeSettings({ contrast: 'medium' }), { result: 'won', durationMs: 1, stats: { correct: 2, points: 100 } }).total).toBe(115);
    expect(scoringRules(normalizeSettings({}))).toHaveLength(3);
  });
});
