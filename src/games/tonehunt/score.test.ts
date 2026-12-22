import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('score', () => {
  it('scores hits and penalizes false taps, never below 0', () => {
    expect(computeScore(normalizeSettings({}), { hits: 20, falseTaps: 4 }).total).toBe(340);
    expect(computeScore(normalizeSettings({}), { hits: 1, falseTaps: 4 }).total).toBe(0);
  });
  it('reads stats from the outcome', () => {
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { hits: 3, falseTaps: 1 } }).total).toBe(45);
    expect(scoringRules(normalizeSettings({}))).toHaveLength(3);
  });
});
