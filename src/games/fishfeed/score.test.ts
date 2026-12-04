import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({}); // normal → ×1

describe('fish feeding score', () => {
  it('gives 5 × fish in the round per fish fed, minus 20 per double feed', () => {
    // Rounds of 4 and 5 fish: 5 × (16 + 25) = 205.
    const r = computeScore(base, { fishFed: 9, fishSquares: 41, doubleFeeds: 2 });
    expect(r.total).toBe(205 - 40);
    expect(r.multiplier).toBeUndefined();
    expect(computeScore(base, { fishFed: 9, fishSquares: 41, doubleFeeds: 0 }).parts).toHaveLength(1);
  });
  it('never goes below 0 and multiplies for speed', () => {
    expect(computeScore(base, { fishFed: 3, fishSquares: 9, doubleFeeds: 10 }).total).toBe(0);
    expect(computeScore(normalizeSettings({ speed: 'fast' }), { fishFed: 4, fishSquares: 16, doubleFeeds: 0 }).total).toBe(96);
    expect(computeScore(normalizeSettings({ speed: 'slow' }), { fishFed: 4, fishSquares: 16, doubleFeeds: 0 }).total).toBe(68);
  });
  it('reads finish stats', () => {
    expect(score(base, { result: 'won', durationMs: 1, stats: { fishFed: 4, fishSquares: 16, doubleFeeds: 1, secPerRound: '—' } }).total).toBe(60);
  });
  it('explains the adaptive rule only when it is on', () => {
    expect(scoringRules(base).join(' ')).toContain('Adaptive');
    expect(scoringRules(normalizeSettings({ adaptive: false })).join(' ')).toContain('Every round adds a fish');
  });
});
