import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('score', () => {
  it('scores right answers times the speed multiplier', () => {
    expect(computeScore(normalizeSettings({}), { correct: 7 }).total).toBe(350);
    expect(computeScore(normalizeSettings({ speed: 'fast' }), { correct: 7 }).total).toBe(455);
    expect(computeScore(normalizeSettings({ speed: 'slow' }), { correct: 7 }).total).toBe(280);
  });
  it('reads stats from the outcome', () => {
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { correct: 3 } }).total).toBe(150);
    expect(scoringRules(normalizeSettings({}))).toHaveLength(2);
  });
});
