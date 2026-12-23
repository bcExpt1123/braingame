import { describe, expect, it } from 'vitest';
import { computeScore, placePoints, score } from './score';
import { normalizeSettings } from './settings';

describe('sweep order score', () => {
  it('scales per-place points by length', () => {
    expect(placePoints(2)).toBe(10);
    expect(placePoints(8)).toBe(40);
  });
  it('applies the speed multiplier', () => {
    expect(computeScore(normalizeSettings({ speed: 'normal' }), { points: 100, placedRight: 5 }).total).toBe(100);
    expect(computeScore(normalizeSettings({ speed: 'fast' }), { points: 100, placedRight: 5 }).total).toBe(120);
    expect(score(normalizeSettings({ speed: 'slow' }), { result: 'won', durationMs: 1, stats: { points: 100, placedRight: 5 } }).total).toBe(85);
  });
});
