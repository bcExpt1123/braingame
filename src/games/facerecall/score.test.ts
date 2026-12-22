import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, pointsPerPick, score } from './score';
import { normalizeSettings } from './settings';

describe('face recall score', () => {
  it('gives 20 × (faces − 1) per right pick', () => {
    expect(pointsPerPick(normalizeSettings({ lineup: 4 }))).toBe(60);
    expect(pointsPerPick(normalizeSettings({ lineup: 6 }))).toBe(100);
    expect(pointsPerPick(normalizeSettings({ lineup: 9 }))).toBe(160);
  });

  it('has no multiplier at low similarity and 1 s wait', () => {
    const s = normalizeSettings({ lineup: 4, similarity: 'low', delayMs: 1000 });
    const b = computeScore(s, { correct: 10 });
    expect(b.total).toBe(600);
    expect(b.multiplier).toBeUndefined();
  });

  it('multiplies by similarity and wait', () => {
    expect(difficultyMultiplier(normalizeSettings({ similarity: 'medium', delayMs: 1000 }))).toBe(1.3);
    expect(difficultyMultiplier(normalizeSettings({ similarity: 'high', delayMs: 6000 }))).toBe(1.92);
    expect(computeScore(normalizeSettings({ lineup: 9, similarity: 'high', delayMs: 6000 }), { correct: 12 }).total).toBe(3686);
  });

  it('reads finish stats', () => {
    const s = normalizeSettings({});
    expect(score(s, { result: 'won', durationMs: 60_000, stats: { correct: 9 } }).total).toBe(1287);
    expect(score(s, { result: 'won', durationMs: 60_000, stats: {} }).total).toBe(0);
  });
});
