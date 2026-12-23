import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('same as last overdrive score', () => {
  it('adds right answers and the streak bonus, minus wrong answers', () => {
    const r = computeScore(normalizeSettings({}), { correct: 10, wrong: 2, points: 210 });
    expect(r.parts.map((p) => p.points)).toEqual([150, 60, -40]);
    expect(r.total).toBe(170);
  });
  it('scales to a minute and by the symbol set', () => {
    expect(computeScore(normalizeSettings({ durationSec: 90, symbols: 6 }), { correct: 10, wrong: 0, points: 150 }).total).toBe(110);
    expect(computeScore(normalizeSettings({ durationSec: 45, symbols: 4 }), { correct: 10, wrong: 0, points: 150 }).total).toBe(180);
  });
  it('counts misses as wrong and never goes below 0', () => {
    expect(score(normalizeSettings({}), { durationMs: 1, stats: { correct: 1, wrong: 1, missed: 2, points: 15 } }).total).toBe(0);
  });
  it('states the multiplier and falls back to defaults', () => {
    expect(scoringRules(normalizeSettings({ symbols: 6 })).join(' ')).toContain('×1.1 in all');
    expect(normalizeSettings({ durationSec: 7, symbols: 3 })).toEqual(normalizeSettings({}));
  });
});
