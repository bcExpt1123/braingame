import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score } from './score';
import { normalizeSettings } from './settings';

const unlimited = normalizeSettings({ displayMs: 0 });

describe('line up score', () => {
  it('scores 400 ÷ the threshold in screen pixels', () => {
    expect(computeScore(unlimited, { correct: 40, thresholdPx: 4 }).total).toBe(100);
    expect(computeScore(unlimited, { correct: 40, thresholdPx: 1 }).total).toBe(400);
    expect(computeScore(unlimited, { correct: 40, thresholdPx: 0.25 }).total).toBe(1600);
    expect(computeScore(unlimited, { correct: 40, thresholdPx: 1 }).multiplier).toBeUndefined();
  });
  it('caps at the smallest shift and gives 0 with no right answers', () => {
    expect(computeScore(unlimited, { correct: 60, thresholdPx: 0.01 }).total).toBe(8000);
    expect(computeScore(unlimited, { correct: 0, thresholdPx: 16 }).total).toBe(0);
  });
  it('applies the display time multiplier', () => {
    expect(difficultyMultiplier(normalizeSettings({ displayMs: 500 }))).toBe(1.15);
    expect(difficultyMultiplier(normalizeSettings({ displayMs: 200 }))).toBe(1.3);
    expect(computeScore(normalizeSettings({ displayMs: 200 }), { correct: 30, thresholdPx: 0.5 }).total).toBe(1040);
  });
  it('reads finish stats', () => {
    expect(score(unlimited, { result: 'won', durationMs: 60_000, stats: { correct: 45, thresholdPx: 0.8, bestPx: 0.41 } }).total).toBe(500);
  });
});
