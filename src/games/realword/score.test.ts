import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({}); // 60 s → ×1

describe('real word score', () => {
  it('gives 10 per right answer minus 15 per wrong answer', () => {
    const r = computeScore(base, { correct: 50, wrong: 4 });
    expect(r.parts.map((p) => p.points)).toEqual([500, -60]);
    expect(r.total).toBe(440);
    expect(r.multiplier).toBeUndefined();
  });
  it('scales to a minute', () => {
    expect(computeScore(normalizeSettings({ durationSec: 90 }), { correct: 60, wrong: 0 }).total).toBe(402);
    expect(computeScore(normalizeSettings({ durationSec: 45 }), { correct: 30, wrong: 0 }).total).toBe(399);
  });
  it('never goes below zero, so guessing does not pay', () => {
    expect(computeScore(base, { correct: 20, wrong: 20 }).total).toBe(0);
  });
  it('reads finish stats and states this round’s factor', () => {
    expect(score(base, { result: 'won', durationMs: 60000, stats: { correct: 6, wrong: 1, medianRealMs: '—' } }).total).toBe(45);
    expect(scoringRules(normalizeSettings({ durationSec: 45 })).join(' ')).toContain('this round ×1.33');
  });
});
