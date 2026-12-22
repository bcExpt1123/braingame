import { describe, expect, it } from 'vitest';
import { computeScore, pointsPerCount, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('pantry count score', () => {
  it('gives more per right count for more moves and item types', () => {
    expect(pointsPerCount({ events: 10, types: 3 })).toBe(175);
    expect(pointsPerCount({ events: 20, types: 5 })).toBe(325);
    expect(pointsPerCount({ events: 6, types: 2 })).toBe(110);
  });
  it('applies the speed multiplier', () => {
    expect(computeScore(normalizeSettings({}), 8).total).toBe(1400);
    expect(computeScore(normalizeSettings({ speed: 'fast' }), 8).total).toBe(1820);
    expect(computeScore(normalizeSettings({ speed: 'slow' }), 8).total).toBe(1120);
    expect(computeScore(normalizeSettings({}), 0).total).toBe(0);
  });
  it('reads finish stats and explains the rules', () => {
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { correct: 2, medianMs: '—' } }).total).toBe(350);
    expect(scoringRules(normalizeSettings({})).join(' ')).toContain('175');
  });
});
