import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('tight letters score', () => {
  it('adds the points for right letters', () => {
    const r = computeScore(normalizeSettings({ distance: 0.45 }), { correct: 10, correctPoints: 300 });
    expect(r.total).toBe(300);
    expect(r.multiplier).toBeUndefined();
  });
  it('scales with distance from the dot', () => {
    expect(computeScore(normalizeSettings({ distance: 0.6 }), { correct: 4, correctPoints: 100 }).total).toBe(115);
    expect(computeScore(normalizeSettings({ distance: 0.3 }), { correct: 4, correctPoints: 100 }).total).toBe(90);
  });
  it('reads the outcome stats', () => {
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { correct: 2, correctPoints: 70 } }).total).toBe(70);
  });
  it('states the multiplier and falls back to defaults', () => {
    expect(scoringRules(normalizeSettings({ distance: 0.6 })).join(' ')).toContain('×1.15');
    expect(normalizeSettings({ distance: 2, startSpacing: 1, side: 'up', trials: 3 })).toEqual(normalizeSettings({}));
  });
});
