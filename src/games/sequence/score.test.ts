import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, headStartPoints, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({}); // squares 3×3, forward, from 3, 2 lives, normal → ×1

describe('sequence score', () => {
  it('gives 10 per item of every recalled sequence, plus the head start', () => {
    // Recalled 3, 4, 5 → 120, head start for length 2 → 20.
    const r = computeScore(base, { recalledItems: 12, recalled: 3, bestSpan: 5 });
    expect(r.total).toBe(140);
    expect(r.multiplier).toBeUndefined();
  });
  it('gives the head start only after recalling a sequence of the start length', () => {
    const s = normalizeSettings({ startLength: 5 });
    expect(headStartPoints(5)).toBe(20 + 30 + 40);
    expect(computeScore(s, { recalledItems: 0, recalled: 0, bestSpan: 0 }).total).toBe(0);
    expect(computeScore(s, { recalledItems: 5, recalled: 1, bestSpan: 5 }).total).toBe(50 + 90);
    expect(headStartPoints(2)).toBe(0);
  });
  it('multiplies for difficulty', () => {
    expect(difficultyMultiplier(normalizeSettings({ order: 'backward' }))).toBe(1.3);
    expect(difficultyMultiplier(normalizeSettings({ grid: 4, lives: 1, speed: 'fast' }))).toBe(1.52);
    // The grid size does not count in digits mode.
    expect(difficultyMultiplier(normalizeSettings({ mode: 'digits', grid: 4 }))).toBe(1);
    expect(difficultyMultiplier(normalizeSettings({ lives: 3, speed: 'slow' }))).toBe(0.77);
    const r = computeScore(normalizeSettings({ order: 'backward' }), { recalledItems: 12, recalled: 3, bestSpan: 5 });
    expect(r.total).toBe(182);
  });
  it('reads finish stats', () => {
    expect(score(base, { result: 'won', durationMs: 1, stats: { recalledItems: 7, recalled: 2, bestSpan: 4, msPerItem: '—' } }).total).toBe(90);
  });
  it('mentions the head start only when starting above 2', () => {
    expect(scoringRules(normalizeSettings({ startLength: 2 })).join(' ')).not.toContain('Head start');
    expect(scoringRules(base).join(' ')).toContain('Head start');
  });
});
