import { describe, expect, it } from 'vitest';
import { wordPoints } from './rules';
import { computeScore, perMinuteFactor, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('anagram score', () => {
  it('gives points by word length', () => {
    expect([4, 5, 6, 7, 8].map(wordPoints)).toEqual([40, 60, 90, 130, 180]);
  });
  it('subtracts hints and scales a 90 s round to a minute', () => {
    const s = normalizeSettings({ durationSec: 90 });
    const r = computeScore(s, { solved: 5, lengthPoints: 300, hints: 3 });
    expect(r.parts.map((p) => p.points)).toEqual([300, -30]);
    expect(r.multiplier?.value).toBe(0.67);
    expect(r.total).toBe(Math.round(270 * 0.67));
  });
  it('has no multiplier for a 60 s round and never goes below zero', () => {
    const s = normalizeSettings({ durationSec: 60 });
    expect(computeScore(s, { solved: 2, lengthPoints: 100, hints: 0 })).toMatchObject({ total: 100, multiplier: undefined });
    expect(computeScore(s, { solved: 0, lengthPoints: 0, hints: 4 }).total).toBe(0);
  });
  it('reads the finish stats', () => {
    const s = normalizeSettings({ durationSec: 120 });
    expect(perMinuteFactor(s)).toBe(0.5);
    expect(score(s, { result: 'won', durationMs: 120_000, stats: { solved: 4, lengthPoints: 250, hints: 1 } }).total).toBe(120);
  });
  it('explains the rules for the round', () => {
    const text = scoringRules(normalizeSettings({ durationSec: 180 })).join(' ');
    expect(text).toContain('8 letters 180');
    expect(text).toContain('×0.33');
  });
});

describe('normalizeSettings', () => {
  it('fills defaults and rejects bad values', () => {
    expect(normalizeSettings(null)).toEqual({ durationSec: 90, startLength: 4 });
    expect(normalizeSettings({ durationSec: 45, startLength: 9 })).toEqual({ durationSec: 90, startLength: 4 });
    expect(normalizeSettings({ durationSec: '180', startLength: '6' })).toEqual({ durationSec: 180, startLength: 6 });
  });
});
