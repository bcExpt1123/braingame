import { describe, expect, it } from 'vitest';
import { cardMultiplier, computeScore, trialPoints } from './score';
import { normalizeSettings } from './settings';

describe('edge flash score', () => {
  it('pays more at shorter flashes', () => {
    expect(trialPoints(500)).toBe(16);
    expect(trialPoints(150)).toBe(30);
    expect(trialPoints(40)).toBe(85);
  });
  it('scales with the card count', () => {
    expect(cardMultiplier(4)).toBe(0.67);
    expect(cardMultiplier(8)).toBe(1.33);
    expect(computeScore(normalizeSettings({ cards: 6 }), { points: 90, correct: 3 }).total).toBe(90);
    expect(computeScore(normalizeSettings({ cards: 8 }), { points: 90, correct: 3 }).total).toBe(120);
  });
});
