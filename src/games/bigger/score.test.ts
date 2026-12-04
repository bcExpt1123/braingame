import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, roundMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const plain = normalizeSettings({ ops: 'addsub', range: 'medium', durationSec: 60, allowEqual: false }); // ×1

describe('which is bigger score', () => {
  it('gives 20 per right answer + 25 per 5 in a row − 20 per wrong answer', () => {
    const r = computeScore(plain, { correct: 30, wrong: 3, streakBonuses: 4 });
    expect(r.parts.map((p) => p.points)).toEqual([600, 100, -60]);
    expect(r.total).toBe(640);
    expect(r.multiplier).toBeUndefined();
  });
  it('multiplies for operations, number range, Equal and round length', () => {
    expect(difficultyMultiplier(normalizeSettings({}))).toBe(1.32); // all four × medium × Equal on
    expect(difficultyMultiplier(normalizeSettings({ ops: 'muldiv', range: 'large', allowEqual: false }))).toBe(1.43);
    expect(difficultyMultiplier(normalizeSettings({ ops: 'addsub', range: 'small', allowEqual: false }))).toBe(0.8);
    expect(roundMultiplier(normalizeSettings({ durationSec: 90 }))).toBe(0.88);
  });
  it('never goes below zero and reads finish stats', () => {
    expect(computeScore(plain, { correct: 1, wrong: 4, streakBonuses: 0 }).total).toBe(0);
    expect(score(plain, { result: 'won', durationMs: 60000, stats: { correct: 5, wrong: 0, streakBonuses: 1, medianRtMs: '—' } }).total).toBe(125);
  });
  it('states this round’s multiplier in the rules', () => {
    expect(scoringRules(normalizeSettings({})).join(' ')).toContain('this round: ×1.32 in all');
  });
});
