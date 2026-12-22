import { describe, expect, it } from 'vitest';
import { computeScore, roundMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const short = normalizeSettings({ length: 'short' }); // 60 s, short → ×1

describe('sense or nonsense score', () => {
  it('gives 10 per right answer minus 15 per wrong answer', () => {
    const r = computeScore(short, { correct: 30, wrong: 2 });
    expect(r.parts.map((p) => p.points)).toEqual([300, -30]);
    expect(r.total).toBe(270);
    expect(r.multiplier).toBeUndefined();
  });
  it('scales to a minute and by sentence length', () => {
    expect(roundMultiplier(normalizeSettings({ length: 'short', durationSec: 120 }))).toBe(0.5);
    expect(roundMultiplier(normalizeSettings({ length: 'long', durationSec: 90 }))).toBe(1.13);
    expect(computeScore(normalizeSettings({ length: 'medium' }), { correct: 20, wrong: 0 }).total).toBe(260);
  });
  it('never goes below zero, so guessing does not pay', () => {
    expect(computeScore(short, { correct: 20, wrong: 20 }).total).toBe(0);
  });
  it('reads finish stats and states this round’s multiplier', () => {
    expect(score(short, { result: 'won', durationMs: 60000, stats: { correct: 6, wrong: 1, medianRtMs: '—' } }).total).toBe(45);
    expect(scoringRules(normalizeSettings({ length: 'long' })).join(' ')).toContain('this round: ×1.7 in all');
  });
});
