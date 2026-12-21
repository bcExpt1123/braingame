import { describe, expect, it } from 'vitest';
import { computeScore, roundMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const plain = normalizeSettings({ distractors: false }); // 60 s, 3×3 → ×1

describe('same place score', () => {
  it('gives 10 per right answer plus the streak multiplier, minus 20 per wrong answer', () => {
    const r = computeScore(plain, { correct: 12, wrong: 2, points: 170 });
    expect(r.parts.map((p) => p.points)).toEqual([120, 50, -40]);
    expect(r.total).toBe(130);
    expect(r.multiplier).toBeUndefined();
  });
  it('multiplies by round length, grid and distractors', () => {
    expect(roundMultiplier(normalizeSettings({}))).toBe(1.2);
    expect(roundMultiplier(normalizeSettings({ grid: 4 }))).toBe(1.32);
    expect(roundMultiplier(normalizeSettings({ grid: 2, distractors: false }))).toBe(0.9);
    expect(roundMultiplier(normalizeSettings({ durationSec: 90, distractors: false }))).toBe(0.67);
    expect(computeScore(normalizeSettings({}), { correct: 5, wrong: 0, points: 50 }).total).toBe(60);
  });
  it('never goes below zero and reads finish stats', () => {
    expect(computeScore(plain, { correct: 1, wrong: 5, points: 10 }).total).toBe(0);
    expect(score(plain, { result: 'won', durationMs: 60_000, stats: { correct: 6, wrong: 0, points: 70, medianRtMs: '—' } }).total).toBe(70);
  });
  it('states this round’s multiplier in the rules', () => {
    expect(scoringRules(normalizeSettings({ grid: 4 })).join(' ')).toContain('this round: ×1.32 in all');
  });
});
