import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({}); // 4×4, normal show → ×1

describe('flash grid score', () => {
  it('gives 5 × pattern size per right tile and takes 20 per wrong tile', () => {
    // Boards of 3 and 4 tiles, all right: 9 + 16 = 25 weighted → 125.
    const r = computeScore(base, { correctTiles: 7, weightedTiles: 25, wrongTaps: 0 });
    expect(r.total).toBe(125);
    expect(r.parts).toHaveLength(1);
    expect(r.multiplier).toBeUndefined();
    expect(computeScore(base, { correctTiles: 7, weightedTiles: 25, wrongTaps: 2 }).total).toBe(85);
  });
  it('never goes below zero', () => {
    expect(computeScore(base, { correctTiles: 0, weightedTiles: 0, wrongTaps: 5 }).total).toBe(0);
  });
  it('multiplies for show time and starting grid', () => {
    expect(difficultyMultiplier(normalizeSettings({ show: 'short' }))).toBe(1.2);
    expect(difficultyMultiplier(normalizeSettings({ show: 'long', grid: 7 }))).toBe(1.11);
    expect(difficultyMultiplier(normalizeSettings({ grid: 5, show: 'short' }))).toBe(1.32);
    expect(computeScore(normalizeSettings({ show: 'short' }), { correctTiles: 7, weightedTiles: 25, wrongTaps: 0 }).total).toBe(150);
  });
  it('reads finish stats', () => {
    expect(score(base, { result: 'won', durationMs: 1, stats: { correctTiles: 3, weightedTiles: 9, wrongTaps: 1 } }).total).toBe(25);
  });
  it('states this game’s multiplier in the rules', () => {
    expect(scoringRules(normalizeSettings({ show: 'short' })).join(' ')).toContain('this game: ×1.2');
  });
});
