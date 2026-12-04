import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, pathPoints, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({}); // 10 stones, normal, forward → ×1

describe('stepping score', () => {
  it('gives 5 × length per hop of every retraced path, plus 5 per right tap before a slip', () => {
    expect(pathPoints(3)).toBe(45);
    expect(pathPoints(6)).toBe(180);
    const r = computeScore(base, { completed: 2, pathPoints: 45 + 80, completedHops: 7, partialHops: 3 });
    expect(r.total).toBe(125 + 15);
    expect(r.parts).toHaveLength(2);
    expect(r.multiplier).toBeUndefined();
    expect(computeScore(base, { completed: 0, pathPoints: 0, completedHops: 0, partialHops: 0 }).parts).toHaveLength(1);
  });
  it('multiplies for difficulty', () => {
    expect(difficultyMultiplier(normalizeSettings({ order: 'reverse' }))).toBe(1.3);
    expect(difficultyMultiplier(normalizeSettings({ stones: 16, speed: 'fast', order: 'reverse' }))).toBe(1.72);
    expect(difficultyMultiplier(normalizeSettings({ stones: 6, speed: 'slow' }))).toBe(0.77);
    expect(computeScore(normalizeSettings({ order: 'reverse' }), { completed: 1, pathPoints: 100, completedHops: 4, partialHops: 0 }).total).toBe(130);
  });
  it('reads finish stats', () => {
    expect(score(base, { result: 'won', durationMs: 1, stats: { completed: 1, pathPoints: 45, completedHops: 3, partialHops: 2, msPerHop: '—' } }).total).toBe(55);
  });
  it('states this game multiplier in the rules', () => {
    expect(scoringRules(normalizeSettings({ order: 'reverse' })).join(' ')).toContain('this game: ×1.3');
  });
});
