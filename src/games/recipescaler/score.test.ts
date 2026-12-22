import { describe, expect, it } from 'vitest';
import { computeScore, score } from './score';
import { normalizeSettings } from './settings';

describe('recipe scaler score', () => {
  it('gives 10 per right amount, takes 5 per wrong one, and scales by factor set', () => {
    expect(computeScore(normalizeSettings({ factors: 'simple' }), { correct: 20, wrong: 4 }).total).toBe(180);
    expect(computeScore(normalizeSettings({ factors: 'mixed' }), { correct: 20, wrong: 4 }).total).toBe(216);
    expect(computeScore(normalizeSettings({ factors: 'tricky' }), { correct: 20, wrong: 4 }).total).toBe(270);
    expect(computeScore(normalizeSettings({}), { correct: 0, wrong: 9 }).total).toBe(0);
  });
  it('reads finish stats', () => {
    expect(score(normalizeSettings({ factors: 'simple' }), { result: 'won', durationMs: 1, stats: { correct: 3, wrong: 1 } }).total).toBe(25);
  });
});
