import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const plain = normalizeSettings({ reversals: false }); // medium, no reversals → ×1

describe('card shift score', () => {
  it('gives 10 per right sort plus the speed bonus, and takes 10 per error', () => {
    const r = computeScore(plain, { correct: 40, errors: 10, speedBonus: 230 });
    expect(r.parts.map((p) => p.points)).toEqual([400, 230, -100]);
    expect(r.total).toBe(530);
    expect(r.multiplier).toBeUndefined();
  });
  it('multiplies for switch rate and reversals', () => {
    expect(difficultyMultiplier(normalizeSettings({}))).toBe(1.2);
    expect(difficultyMultiplier(normalizeSettings({ switchRate: 'high', reversals: false }))).toBe(1.15);
    expect(difficultyMultiplier(normalizeSettings({ switchRate: 'high' }))).toBe(1.38);
    expect(difficultyMultiplier(normalizeSettings({ switchRate: 'low', reversals: false }))).toBe(0.9);
  });
  it('never goes below zero, and counts misses as errors', () => {
    expect(computeScore(plain, { correct: 1, errors: 20, speedBonus: 5 }).total).toBe(0);
    expect(score(plain, { result: 'won', durationMs: 1, stats: { correct: 20, wrong: 3, missed: 2, speedBonus: 100, medianRtMs: '—' } }).total).toBe(250);
  });
  it('states this game’s multiplier in the rules', () => {
    expect(scoringRules(normalizeSettings({ switchRate: 'high' })).join(' ')).toContain('this game: ×1.38');
  });
});
