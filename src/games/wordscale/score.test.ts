import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const plain = normalizeSettings({ limitSec: 0 }); // ×1

describe('word scale score', () => {
  it('gives 10 per word in place and 30 per perfect scale', () => {
    const r = computeScore(plain, { rightPlaces: 40, perfect: 9 });
    expect(r.parts.map((p) => p.points)).toEqual([400, 270]);
    expect(r.total).toBe(670);
    expect(r.multiplier).toBeUndefined();
  });
  it('multiplies for a time limit', () => {
    expect(difficultyMultiplier(normalizeSettings({ limitSec: 30 }))).toBe(1.1);
    expect(computeScore(normalizeSettings({ limitSec: 15 }), { rightPlaces: 20, perfect: 0 }).total).toBe(250);
  });
  it('reads finish stats and states the multiplier', () => {
    expect(score(plain, { result: 'won', durationMs: 1, stats: { rightPlaces: 7, perfect: 1, accuracy: 70 } }).total).toBe(100);
    expect(scoringRules(normalizeSettings({ limitSec: 15 })).join(' ')).toContain('this round: ×1.25');
  });
});
