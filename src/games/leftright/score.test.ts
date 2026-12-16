import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const s = normalizeSettings({ angles: 'right' }); // multiplier 1
const base = { correct: 20, errors: 0, meanRtMs: 1500, won: true };

describe('left or right score', () => {
  it('par speed gives the base', () => {
    const r = computeScore(s, base);
    expect(r.total).toBe(1000);
    expect(r.multiplier).toBeUndefined();
  });
  it('speed bonus is capped at +100% and −50%', () => {
    expect(computeScore(s, { ...base, meanRtMs: 750 }).total).toBe(1500);
    expect(computeScore(s, { ...base, meanRtMs: 0 }).total).toBe(2000);
    expect(computeScore(s, { ...base, meanRtMs: 20_000 }).total).toBe(500);
  });
  it('a wrong answer cancels a right one, and the total never goes below zero', () => {
    expect(computeScore(s, { ...base, correct: 15, errors: 5 }).total).toBe(15 * 50 - 5 * 50);
    expect(computeScore(s, { ...base, correct: 2, errors: 18 }).total).toBe(0);
  });
  it('any angle earns ×1.2', () => {
    const any = normalizeSettings({ angles: 'any' });
    expect(difficultyMultiplier(any)).toBe(1.2);
    expect(computeScore(any, base).total).toBe(1200);
  });
  it('gives no speed bonus for an unfinished round', () => {
    expect(computeScore(s, { ...base, correct: 5, won: false, meanRtMs: 1 }).total).toBe(250);
  });
  it('reads the finish stats', () => {
    expect(score(s, { result: 'won', durationMs: 40_000, stats: { correct: 20, errors: 0, meanRtMs: 1500, uprightRtMs: '—' } }).total).toBe(1000);
  });
  it('explains the rules for the round', () => {
    expect(scoringRules(normalizeSettings({ trials: 40, angles: 'any' })).join(' ')).toContain('up to 2000');
  });
});

describe('normalizeSettings', () => {
  it('fills defaults and drops bad values', () => {
    expect(normalizeSettings(null)).toEqual({ trials: 24, angles: 'any', shapes: ['hand', 'foot', 'figure', 'car'] });
    expect(normalizeSettings({ trials: 15, angles: 'diagonal', shapes: [] })).toEqual({ trials: 24, angles: 'any', shapes: ['hand', 'foot', 'figure', 'car'] });
    expect(normalizeSettings({ trials: '40', angles: 'right', shapes: ['car', 'boat', 'hand'] })).toEqual({ trials: 40, angles: 'right', shapes: ['hand', 'car'] });
  });
});
