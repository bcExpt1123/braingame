import { describe, expect, it } from 'vitest';
import { computeScore, roundMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const base = { levelSum: 30, correct: 20, errors: 0, streakBonuses: 0 };

describe('quick math score', () => {
  it('gives 10 × level per correct answer in a plain 60 s round', () => {
    const s = normalizeSettings({ mode: 'add', durationSec: 60 });
    const r = computeScore(s, base);
    expect(r.total).toBe(300);
    expect(r.multiplier).toBeUndefined();
  });
  it('adds streak bonuses and subtracts wrong answers', () => {
    const s = normalizeSettings({ mode: 'sub' });
    expect(computeScore(s, { ...base, streakBonuses: 2, errors: 3 }).total).toBe(300 + 50 - 60);
  });
  it('never goes below zero', () => {
    expect(computeScore(normalizeSettings({ mode: 'add' }), { levelSum: 0, correct: 0, errors: 10, streakBonuses: 0 }).total).toBe(0);
  });
  it('scales to a minute and applies the mode multiplier', () => {
    expect(roundMultiplier(normalizeSettings({ mode: 'add', durationSec: 30 }))).toBe(2);
    expect(roundMultiplier(normalizeSettings({ mode: 'add', durationSec: 120 }))).toBe(0.5);
    expect(roundMultiplier(normalizeSettings({ mode: 'missing', durationSec: 60 }))).toBe(1.3);
    const s = normalizeSettings({ mode: 'div', durationSec: 30 });
    const r = computeScore(s, base);
    expect(r.multiplier?.value).toBe(2.4);
    expect(r.total).toBe(720);
  });
  it('reads the finish stats', () => {
    const s = normalizeSettings({ mode: 'add' });
    expect(score(s, { result: 'won', durationMs: 60_000, stats: { levelSum: 12, correct: 10, errors: 1, streakBonuses: 2 } }).total).toBe(
      120 + 50 - 20,
    );
  });
  it('explains the rules for the round', () => {
    expect(scoringRules(normalizeSettings({ mode: 'missing', durationSec: 30 })).join(' ')).toContain('×2.6');
  });
});

describe('normalizeSettings', () => {
  it('fills defaults and clamps bad values', () => {
    expect(normalizeSettings(null)).toEqual({ mode: 'mixed', durationSec: 60, startLevel: 1 });
    expect(normalizeSettings({ mode: 'pow', durationSec: 45, startLevel: 99 })).toEqual({ mode: 'mixed', durationSec: 60, startLevel: 5 });
    expect(normalizeSettings({ mode: 'div', durationSec: '90', startLevel: '0' })).toEqual({ mode: 'div', durationSec: 90, startLevel: 1 });
  });
});
