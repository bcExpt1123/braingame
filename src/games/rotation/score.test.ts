import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const s = normalizeSettings({ cells: 5, angles: 'right' }); // multiplier 1
const base = { correct: 20, errors: 0, meanRtMs: 2500, won: true };

describe('mental rotation score', () => {
  it('par speed gives the base', () => {
    const r = computeScore(s, base);
    expect(r.total).toBe(1000);
    expect(r.multiplier).toBeUndefined();
  });
  it('speed bonus is capped at +100% and −50%', () => {
    expect(computeScore(s, { ...base, meanRtMs: 1250 }).total).toBe(1500);
    expect(computeScore(s, { ...base, meanRtMs: 0 }).total).toBe(2000);
    expect(computeScore(s, { ...base, meanRtMs: 20_000 }).total).toBe(500);
  });
  it('a wrong answer cancels a right one, and the total never goes below zero', () => {
    expect(computeScore(s, { ...base, correct: 15, errors: 5 }).total).toBe(15 * 50 - 5 * 50);
    expect(computeScore(s, { ...base, correct: 2, errors: 18 }).total).toBe(0);
  });
  it('applies the difficulty multiplier', () => {
    const hard = normalizeSettings({ cells: 8, angles: 'any' });
    expect(difficultyMultiplier(hard)).toBe(1.56);
    expect(computeScore(hard, base).total).toBe(1560);
    expect(difficultyMultiplier(normalizeSettings({}))).toBe(1.32);
  });
  it('gives no speed bonus for an unfinished round', () => {
    expect(computeScore(s, { ...base, correct: 5, won: false, meanRtMs: 1 }).total).toBe(250);
  });
  it('reads the finish stats', () => {
    expect(score(s, { result: 'won', durationMs: 50_000, stats: { correct: 20, errors: 0, meanRtMs: 2500, msPer90: '—' } }).total).toBe(1000);
  });
  it('explains the rules for the round', () => {
    expect(scoringRules(normalizeSettings({ cells: 8, angles: 'any' })).join(' ')).toContain('×1.56');
  });
});

describe('normalizeSettings', () => {
  it('fills defaults and clamps bad values', () => {
    expect(normalizeSettings(null)).toEqual({ trials: 20, cells: 6, angles: 'any' });
    expect(normalizeSettings({ trials: 15, cells: 99, angles: 'diagonal' })).toEqual({ trials: 20, cells: 8, angles: 'any' });
    expect(normalizeSettings({ trials: '32', cells: '2', angles: 'right' })).toEqual({ trials: 32, cells: 5, angles: 'right' });
  });
});
