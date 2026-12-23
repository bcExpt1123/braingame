import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('two rules overdrive score', () => {
  it('adds right answers and streak bonuses, minus wrong answers and misses', () => {
    const r = computeScore(normalizeSettings({}), { correct: 20, wrong: 2, misses: 2, streakBonuses: 3 });
    expect(r.parts.map((p) => p.points)).toEqual([600, 60, -60, -30]);
    expect(r.total).toBe(570);
  });
  it('scales to a minute and rewards hidden rules', () => {
    expect(computeScore(normalizeSettings({ showRules: false }), { correct: 10, wrong: 0, misses: 0, streakBonuses: 0 }).total).toBe(375);
    expect(computeScore(normalizeSettings({ durationSec: 90 }), { correct: 30, wrong: 0, misses: 0, streakBonuses: 0 }).total).toBe(603);
  });
  it('reads stats, never goes below 0 and falls back to defaults', () => {
    expect(score(normalizeSettings({}), { durationMs: 1, stats: { correct: 1, wrong: 5, misses: 0, streakBonuses: 0 } }).total).toBe(0);
    expect(scoringRules(normalizeSettings({ showRules: false })).join(' ')).toContain('×1.25 in all');
    expect(normalizeSettings({ durationSec: 30, showRules: 'yes' })).toEqual(normalizeSettings({}));
  });
});
