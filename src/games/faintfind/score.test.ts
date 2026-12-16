import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, thresholdPoints } from './score';
import { normalizeSettings } from './settings';

const long = normalizeSettings({ flashMs: 1000 }); // ×1

describe('faint find score', () => {
  it('gives 100 points per halving of the threshold below 64%', () => {
    expect(thresholdPoints(64)).toBe(0);
    expect(thresholdPoints(8)).toBe(300);
    expect(thresholdPoints(1)).toBe(600);
    expect(thresholdPoints(0.5)).toBe(700);
    expect(thresholdPoints(80)).toBe(0);
  });
  it('builds one part from the threshold', () => {
    const r = computeScore(long, 2);
    expect(r.total).toBe(500);
    expect(r.parts).toEqual([{ label: 'Threshold', detail: '2.0% contrast', points: 500 }]);
    expect(r.multiplier).toBeUndefined();
  });
  it('applies the flash time multiplier', () => {
    expect(difficultyMultiplier(normalizeSettings({ flashMs: 250 }))).toBe(1.2);
    expect(difficultyMultiplier(normalizeSettings({ flashMs: 500 }))).toBe(1.1);
    expect(computeScore(normalizeSettings({ flashMs: 250 }), 2).total).toBe(600);
  });
  it('reads finish stats and scores 0 with no threshold', () => {
    expect(score(long, { result: 'won', durationMs: 60_000, stats: { thresholdPct: 4, trials: 40 } }).total).toBe(400);
    expect(score(long, { result: 'won', durationMs: 60_000, stats: { thresholdPct: '—' } }).total).toBe(0);
    expect(computeScore(long, null).total).toBe(0);
  });
});
