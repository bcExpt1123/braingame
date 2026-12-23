import { describe, expect, it } from 'vitest';
import { computeScore, roundMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('sums and letters score', () => {
  it('adds the set points', () => {
    expect(computeScore(normalizeSettings({}), { lettersRight: 12, points: 240 }).total).toBe(240);
  });
  it('scales by sum level and time per sum', () => {
    expect(roundMultiplier(normalizeSettings({ sums: 'hard', sumMs: 3000 }))).toBe(1.5);
    expect(computeScore(normalizeSettings({ sums: 'easy', sumMs: 8000 }), { lettersRight: 5, points: 100 }).total).toBe(68);
  });
  it('reads stats, states the rules and falls back to defaults', () => {
    expect(score(normalizeSettings({}), { durationMs: 1, stats: { lettersRight: 3, points: 45 } }).total).toBe(45);
    expect(scoringRules(normalizeSettings({ sums: 'hard' })).join(' ')).toContain('×1.25.');
    expect(normalizeSettings({ startSize: 7, sums: 'x', sumMs: 1, sets: 2 })).toEqual(normalizeSettings({}));
  });
});
