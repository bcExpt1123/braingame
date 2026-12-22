import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('card back score', () => {
  it('gives 10 × N per right answer', () => {
    const r = computeScore(normalizeSettings({ n: 2, dimension: 'suit' }), { correct: 25 });
    expect(r.total).toBe(500);
    expect(r.multiplier).toBeUndefined();
    expect(computeScore(normalizeSettings({ n: 4, dimension: 'rank' }), { correct: 10 }).total).toBe(400);
    expect(computeScore(normalizeSettings({ n: 1 }), { correct: 0 }).total).toBe(0);
  });
  it('is worth ×1.5 in suit & rank rounds', () => {
    const r = computeScore(normalizeSettings({ n: 3, dimension: 'both' }), { correct: 20 });
    expect(r.total).toBe(900);
    expect(r.multiplier).toEqual({ label: 'Suit & rank', value: 1.5 });
  });
  it('reads finish stats', () => {
    expect(score(normalizeSettings({ n: 2 }), { result: 'won', durationMs: 1, stats: { correct: 7, wrong: 3, medianRtMs: '—' } }).total).toBe(140);
  });
  it('explains the rules for this round', () => {
    expect(scoringRules(normalizeSettings({ n: 3 })).join(' ')).toContain('30 at 3-back');
    expect(scoringRules(normalizeSettings({ dimension: 'both' })).join(' ')).toContain('this round: ×1.5');
  });
});
