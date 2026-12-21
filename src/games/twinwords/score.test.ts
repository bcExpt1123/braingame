import { describe, expect, it } from 'vitest';
import { computeScore, roundMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({}); // 60 s, 6 characters → ×1

describe('twin words score', () => {
  it('gives 10 per right row minus 15 per wrong row', () => {
    const r = computeScore(base, { correct: 30, wrong: 2 });
    expect(r.parts.map((p) => p.points)).toEqual([300, -30]);
    expect(r.total).toBe(270);
    expect(r.multiplier).toBeUndefined();
  });
  it('scales to a minute and by item length', () => {
    expect(roundMultiplier(normalizeSettings({ durationSec: 90 }))).toBe(0.67);
    expect(roundMultiplier(normalizeSettings({ durationSec: 45, length: 8 }))).toBe(1.67);
    expect(computeScore(normalizeSettings({ length: 4 }), { correct: 30, wrong: 0 }).total).toBe(240);
  });
  it('never goes below zero, so guessing does not pay', () => {
    expect(computeScore(base, { correct: 20, wrong: 20 }).total).toBe(0);
  });
  it('reads finish stats and states this round’s multiplier', () => {
    expect(score(base, { result: 'won', durationMs: 60000, stats: { correct: 6, wrong: 1, medianRtMs: '—' } }).total).toBe(45);
    expect(scoringRules(normalizeSettings({ durationSec: 45 })).join(' ')).toContain('this round: ×1.33 in all');
  });
});
