import { describe, expect, it } from 'vitest';
import { computeScore, multiplierFor, score, scoringRules } from './score';
import { DEFAULT_SETTINGS } from './settings';

describe('score', () => {
  it('scores right answers plus gap width', () => {
    const s = { ...DEFAULT_SETTINGS, flashMs: 160 };
    expect(computeScore(s, { right: 20, gapSum: 200 }).total).toBe(20 * 10 + 200 * 2);
    expect(computeScore(s, { right: 20, gapSum: 200 }).multiplier).toBeUndefined();
  });

  it('applies flash time and question multipliers', () => {
    expect(multiplierFor({ ...DEFAULT_SETTINGS, flashMs: 80, question: 'which' })).toBe(1.63);
    expect(multiplierFor({ ...DEFAULT_SETTINGS, flashMs: 200, question: 'same' })).toBe(0.85);
    expect(computeScore({ ...DEFAULT_SETTINGS, flashMs: 120 }, { right: 10, gapSum: 50 }).total).toBe(Math.round(200 * 1.15));
  });

  it('reads the outcome stats and never goes below 0', () => {
    expect(score({ ...DEFAULT_SETTINGS, flashMs: 160 }, { result: 'won', stats: { right: 3, gapSum: 30 } } as never).total).toBe(90);
    expect(computeScore(DEFAULT_SETTINGS, { right: -1, gapSum: -5 }).total).toBe(0);
  });

  it('names the multiplier in the rules', () => {
    expect(scoringRules(DEFAULT_SETTINGS).join(' ')).toMatch(/×1.15/);
  });
});
