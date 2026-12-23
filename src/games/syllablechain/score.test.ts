import { describe, expect, it } from 'vitest';
import { computeScore, itemPoints, multiplier } from './score';
import { normalizeSettings } from './settings';

describe('syllable chain score', () => {
  it('scales item points by length', () => {
    expect(itemPoints(3)).toBe(15);
    expect(itemPoints(10)).toBe(50);
  });
  it('applies set and speed', () => {
    expect(multiplier(normalizeSettings({}))).toBe(1);
    expect(multiplier(normalizeSettings({ set: 'close', speed: 'fast' }))).toBe(1.44);
    expect(computeScore(normalizeSettings({ set: 'a' }), { points: 100, right: 7 }).total).toBe(110);
  });
});
