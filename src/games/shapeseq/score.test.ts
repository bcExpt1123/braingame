import { describe, expect, it } from 'vitest';
import { answerPoints, computeScore, parMs, score, scoringRules, speedBonus } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({}); // 2 rules, no time limit → ×1

describe('shape sequences score', () => {
  it('gives points per right answer by rule count, a speed bonus, and a penalty per miss', () => {
    expect([1, 2, 3].map(answerPoints)).toEqual([60, 80, 100]);
    expect(parMs(2)).toBe(10000);
    expect(speedBonus(2, 0)).toBe(30);
    expect(speedBonus(2, 5000)).toBe(15);
    expect(speedBonus(2, 12000)).toBe(0);
    const r = computeScore(base, { correct: 8, speedPoints: 100, misses: 2 });
    expect(r.total).toBe(640 + 100 - 40);
    expect(r.multiplier).toBeUndefined();
  });
  it('never goes below 0 and multiplies for a time limit', () => {
    expect(computeScore(base, { correct: 0, speedPoints: 0, misses: 5 }).total).toBe(0);
    expect(computeScore(normalizeSettings({ timeLimit: 10 }), { correct: 4, speedPoints: 0, misses: 0 }).total).toBe(400);
    expect(computeScore(normalizeSettings({ timeLimit: 20, rules: 1 }), { correct: 5, speedPoints: 0, misses: 0 }).total).toBe(330);
  });
  it('reads finish stats, counting timeouts as misses', () => {
    expect(score(base, { result: 'won', durationMs: 1, stats: { correct: 2, speedPoints: 10, wrong: 1, timeouts: 1, medianRtMs: 3000 } }).total).toBe(160 + 10 - 40);
  });
  it('mentions timeouts only with a time limit', () => {
    expect(scoringRules(base).join(' ')).not.toContain('running out of time');
    expect(scoringRules(normalizeSettings({ timeLimit: 20 })).join(' ')).toContain('running out of time');
  });
});
