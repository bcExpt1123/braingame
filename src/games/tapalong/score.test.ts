import { describe, expect, it } from 'vitest';
import { notePoints } from './engine';
import { computeScore } from './score';
import { normalizeSettings } from './settings';

describe('tap along score', () => {
  it('scores notes by timing', () => {
    expect(notePoints(null, 120)).toBe(10);
    expect(notePoints(0, 120)).toBe(20);
    expect(notePoints(60, 120)).toBe(15);
    expect(notePoints(-120, 120)).toBe(10);
  });
  it('applies the timing multiplier', () => {
    expect(computeScore(normalizeSettings({ tolerance: 'normal' }), { points: 100, hits: 6 }).total).toBe(100);
    expect(computeScore(normalizeSettings({ tolerance: 'tight' }), { points: 100, hits: 6 }).total).toBe(130);
    expect(computeScore(normalizeSettings({ tolerance: 'loose' }), { points: 100, hits: 6 }).total).toBe(80);
  });
});
