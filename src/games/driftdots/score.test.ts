import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score } from './score';
import { normalizeSettings } from './settings';

const easy = normalizeSettings({ directions: 4, viewMs: 2000 }); // ×1

describe('drift dots score', () => {
  it('sums right-answer points and takes 5 per miss', () => {
    const r = computeScore(easy, { correct: 30, correctPoints: 1200, wrong: 8, timeouts: 2 });
    expect(r.total).toBe(1150);
    expect(r.parts.map((p) => p.label)).toEqual(['Right answers', 'Wrong answers', 'No answer']);
    expect(r.multiplier).toBeUndefined();
  });
  it('never goes below 0', () => {
    expect(computeScore(easy, { correct: 0, correctPoints: 0, wrong: 10, timeouts: 0 }).total).toBe(0);
  });
  it('applies the directions and viewing time multipliers', () => {
    expect(difficultyMultiplier(normalizeSettings({ directions: 8, viewMs: 2000 }))).toBe(1.3);
    expect(difficultyMultiplier(normalizeSettings({ directions: 4, viewMs: 1000 }))).toBe(1.15);
    expect(difficultyMultiplier(normalizeSettings({ directions: 8, viewMs: 500 }))).toBe(1.69);
    expect(computeScore(normalizeSettings({ directions: 8, viewMs: 500 }), { correct: 10, correctPoints: 400, wrong: 0, timeouts: 0 }).total).toBe(676);
  });
  it('reads finish stats', () => {
    expect(score(easy, { result: 'won', durationMs: 60_000, stats: { correct: 20, correctPoints: 800, wrong: 4, timeouts: 0, threshold: '9.1%' } }).total).toBe(780);
  });
});
