import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('ring reader score', () => {
  it('adds the points for right letters', () => {
    const r = computeScore(normalizeSettings({ letters: 6 }), { correct: 10, correctPoints: 250 });
    expect(r.total).toBe(250);
    expect(r.multiplier).toBeUndefined();
  });
  it('scales with letters in the ring', () => {
    expect(computeScore(normalizeSettings({ letters: 8 }), { correct: 4, correctPoints: 100 }).total).toBe(115);
    expect(computeScore(normalizeSettings({ letters: 4 }), { correct: 4, correctPoints: 100 }).total).toBe(90);
  });
  it('reads the outcome stats', () => {
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { correct: 2, correctPoints: 60 } }).total).toBe(60);
  });
  it('states the multiplier and falls back to defaults', () => {
    expect(scoringRules(normalizeSettings({ letters: 8 })).join(' ')).toContain('×1.15');
    expect(normalizeSettings({ letters: 7, startLevel: 2, directions: 'up', trials: 1 })).toEqual(normalizeSettings({}));
  });
});
