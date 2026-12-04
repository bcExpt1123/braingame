import { describe, expect, it } from 'vitest';
import { computeScore, roundMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({}); // 60 s, 4 symbols → ×1

describe('same as last score', () => {
  it('gives 10 per right answer plus the streak multiplier, minus 20 per wrong answer', () => {
    const r = computeScore(base, { correct: 12, wrong: 2, points: 170 });
    expect(r.parts.map((p) => p.points)).toEqual([120, 50, -40]);
    expect(r.total).toBe(130);
    expect(r.multiplier).toBeUndefined();
  });
  it('scales to a minute and by symbol count', () => {
    expect(roundMultiplier(normalizeSettings({ durationSec: 90 }))).toBe(0.67);
    expect(roundMultiplier(normalizeSettings({ durationSec: 45, symbols: 6 }))).toBe(1.47);
    expect(roundMultiplier(normalizeSettings({ symbols: 3 }))).toBe(0.9);
    expect(computeScore(normalizeSettings({ durationSec: 90 }), { correct: 30, wrong: 0, points: 300 }).total).toBe(201);
  });
  it('never goes below zero and reads finish stats', () => {
    expect(computeScore(base, { correct: 1, wrong: 5, points: 10 }).total).toBe(0);
    expect(score(base, { result: 'won', durationMs: 60000, stats: { correct: 6, wrong: 0, points: 70, medianRtMs: '—' } }).total).toBe(70);
  });
  it('states this round’s multiplier in the rules', () => {
    expect(scoringRules(normalizeSettings({ durationSec: 45 })).join(' ')).toContain('this round: ×1.33 in all');
  });
});
