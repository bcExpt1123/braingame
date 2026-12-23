import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('match back overdrive score', () => {
  it('adds right answers and the streak bonus, minus wrong answers', () => {
    const r = computeScore(normalizeSettings({}), { correct: 10, wrong: 2, points: 210 });
    expect(r.parts.map((p) => p.points)).toEqual([150, 60, -40]);
    expect(r.total).toBe(170);
  });
  it('scales by round length and both set sizes', () => {
    expect(computeScore(normalizeSettings({ pictures: 8, colors: 6 }), { correct: 10, wrong: 0, points: 150 }).total).toBe(182);
    expect(computeScore(normalizeSettings({ durationSec: 90, pictures: 4, colors: 4 }), { correct: 10, wrong: 0, points: 150 }).total).toBe(81);
  });
  it('reads the stats, never below 0, and falls back to defaults', () => {
    expect(score(normalizeSettings({}), { durationMs: 1, stats: { correct: 1, wrong: 3, points: 15 } }).total).toBe(0);
    expect(scoringRules(normalizeSettings({ pictures: 8 })).join(' ')).toContain('×1.1 in all');
    expect(normalizeSettings({ durationSec: 1, pictures: 5, colors: 9 })).toEqual(normalizeSettings({}));
  });
});
