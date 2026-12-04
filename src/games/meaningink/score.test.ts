import { describe, expect, it } from 'vitest';
import { computeScore, roundMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({}); // 60 s, 4 colors, 50% conflict → ×1

describe('meaning vs ink score', () => {
  it('gives 10 per right answer plus the streak multiplier, minus 20 per wrong answer', () => {
    const r = computeScore(base, { correct: 12, wrong: 2, points: 170 });
    expect(r.parts.map((p) => p.points)).toEqual([120, 50, -40]);
    expect(r.total).toBe(130);
    expect(r.multiplier).toBeUndefined();
  });
  it('scales to a minute, by colors and by conflict', () => {
    expect(roundMultiplier(normalizeSettings({ durationSec: 90 }))).toBe(0.67);
    expect(roundMultiplier(normalizeSettings({ colors: 6, conflictPct: 75 }))).toBe(1.21);
    expect(roundMultiplier(normalizeSettings({ durationSec: 45, colors: 3, conflictPct: 25 }))).toBe(1.08);
    expect(computeScore(normalizeSettings({ colors: 6, conflictPct: 75 }), { correct: 10, wrong: 0, points: 100 }).total).toBe(121);
  });
  it('never goes below zero and reads finish stats', () => {
    expect(computeScore(base, { correct: 1, wrong: 5, points: 10 }).total).toBe(0);
    expect(score(base, { result: 'won', durationMs: 60000, stats: { correct: 6, wrong: 0, points: 70, conflictCostMs: '—' } }).total).toBe(70);
  });
  it('states this round’s multiplier in the rules', () => {
    expect(scoringRules(normalizeSettings({ colors: 6, conflictPct: 75 })).join(' ')).toContain('this round: ×1.21 in all');
  });
});
