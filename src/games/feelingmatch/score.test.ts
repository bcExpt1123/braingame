import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const easy = normalizeSettings({ set: 'basic', choices: 3, showMs: 2000 }); // ×1

describe('feeling match score', () => {
  it('gives 50 per right match plus the speed bonus', () => {
    const r = computeScore(easy, { correct: 10, bonus: 120 });
    expect(r.parts.map((p) => p.points)).toEqual([500, 120]);
    expect(r.total).toBe(620);
    expect(r.multiplier).toBeUndefined();
  });
  it('multiplies by expressions, choices and show time', () => {
    expect(difficultyMultiplier(normalizeSettings({}))).toBe(1.45);
    const hard = normalizeSettings({ set: 'subtle', choices: 6, showMs: 500 });
    expect(difficultyMultiplier(hard)).toBe(2.34);
    expect(computeScore(hard, { correct: 10, bonus: 0 }).total).toBe(1170);
  });
  it('reads finish stats', () => {
    expect(score(easy, { result: 'won', durationMs: 60_000, stats: { correct: 4, bonus: 30, topMixUp: '—' } }).total).toBe(230);
    expect(score(easy, { result: 'won', durationMs: 60_000, stats: {} }).total).toBe(0);
  });
  it('states this round’s multiplier in the rules', () => {
    expect(scoringRules(normalizeSettings({})).join(' ')).toContain('Together this round: ×1.45');
  });
});
