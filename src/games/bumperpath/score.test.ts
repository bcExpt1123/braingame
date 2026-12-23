import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('bumper path score', () => {
  it('adds the points for right exits', () => {
    expect(computeScore(normalizeSettings({}), { correct: 4, rounds: 12, points: 180 }).total).toBe(180);
  });
  it('scales by look time', () => {
    expect(computeScore(normalizeSettings({ previewMs: 2000 }), { correct: 2, rounds: 8, points: 100 }).total).toBe(125);
    expect(computeScore(normalizeSettings({ previewMs: 6000 }), { correct: 2, rounds: 8, points: 100 }).total).toBe(85);
  });
  it('reads the stats, states the rules and falls back to defaults', () => {
    expect(score(normalizeSettings({}), { durationMs: 1, stats: { correct: 1, rounds: 8, points: 40 } }).total).toBe(40);
    expect(scoringRules(normalizeSettings({ bumpers: 9 })).join(' ')).toContain('55 + 5 per bounce');
    expect(normalizeSettings({ size: 3, bumpers: 4, previewMs: 1, rounds: 5 })).toEqual(normalizeSettings({}));
  });
});
