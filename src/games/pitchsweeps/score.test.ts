import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('score', () => {
  it('sums the per-answer points', () => {
    expect(computeScore(normalizeSettings({}), { correct: 3, points: 120 }).total).toBe(120);
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { correct: 2, points: 75 } }).total).toBe(75);
    expect(scoringRules(normalizeSettings({}))).toHaveLength(3);
  });
});
