import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('score', () => {
  it('scores names and penalizes wrong matches', () => {
    expect(computeScore(normalizeSettings({}), { names: 10, jobs: 0, wrong: 2 }).total).toBe(280);
    expect(computeScore(normalizeSettings({}), { names: 10, jobs: 0, wrong: 2 }).parts).toHaveLength(2);
  });
  it('adds jobs in name + job mode and applies the study multiplier', () => {
    expect(computeScore(normalizeSettings({ details: 'job' }), { names: 4, jobs: 3, wrong: 1 }).total).toBe(120 + 60 - 10);
    expect(computeScore(normalizeSettings({ study: 'short' }), { names: 4, jobs: 0, wrong: 0 }).total).toBe(150);
    expect(computeScore(normalizeSettings({}), { names: 0, jobs: 0, wrong: 4 }).total).toBe(0);
  });
  it('reads stats from the outcome', () => {
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { names: 2, wrong: 1 } }).total).toBe(50);
    expect(scoringRules(normalizeSettings({ details: 'job' }))[0]).toContain('job');
  });
});
