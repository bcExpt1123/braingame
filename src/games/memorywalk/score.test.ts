import { describe, expect, it } from 'vitest';
import { computeScore, roundMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('memory walk score', () => {
  it('adds full and partial credit', () => {
    const r = computeScore(normalizeSettings({}), { right: 6, elsewhere: 2 });
    expect(r.parts.map((p) => p.points)).toEqual([60, 6]);
    expect(r.total).toBe(66);
  });
  it('scales by recall order, answer mode and time per stop', () => {
    expect(roundMultiplier(normalizeSettings({ order: 'random', answer: 'type', stopMs: 2000 }))).toBe(1.95);
    expect(computeScore(normalizeSettings({ order: 'backward' }), { right: 10, elsewhere: 0 }).total).toBe(120);
  });
  it('reads stats, states the rules and falls back to defaults', () => {
    expect(score(normalizeSettings({}), { durationMs: 1, stats: { right: 1, elsewhere: 1 } }).total).toBe(13);
    expect(scoringRules(normalizeSettings({ order: 'random' })).join(' ')).toContain('Yours: ×1.3');
    expect(normalizeSettings({ stops: 7, stopMs: 1, order: 'up', answer: 'say' })).toEqual(normalizeSettings({}));
  });
});
