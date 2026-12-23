import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({ patches: 6, viewMs: 600 }); // ×1

describe('edge motion score', () => {
  it('sums right-patch points and takes 5 per miss', () => {
    const r = computeScore(base, { correct: 20, correctPoints: 600, wrong: 4, timeouts: 2 });
    expect(r.total).toBe(570);
    expect(r.parts.map((p) => p.label)).toEqual(['Right patches', 'Wrong patches', 'No answer']);
    expect(r.multiplier).toBeUndefined();
  });
  it('never goes below 0', () => {
    expect(computeScore(base, { correct: 0, correctPoints: 0, wrong: 10, timeouts: 0 }).total).toBe(0);
  });
  it('applies the patch and viewing time multipliers', () => {
    expect(difficultyMultiplier(normalizeSettings({ patches: 8, viewMs: 200 }))).toBe(1.61);
    expect(difficultyMultiplier(normalizeSettings({ patches: 4, viewMs: 1000 }))).toBe(0.68);
    expect(computeScore(normalizeSettings({ patches: 8, viewMs: 600 }), { correct: 3, correctPoints: 100, wrong: 0, timeouts: 0 }).total).toBe(115);
  });
  it('reads the outcome stats', () => {
    expect(score(base, { result: 'won', durationMs: 1000, stats: { correct: 2, correctPoints: 50, wrong: 1, timeouts: 0 } }).total).toBe(45);
  });
  it('states the multiplier for this round', () => {
    expect(scoringRules(normalizeSettings({ patches: 8, viewMs: 200 })).at(-1)).toContain('×1.61');
  });
  it('falls back to defaults for bad settings', () => {
    expect(normalizeSettings({ patches: 7, viewMs: 1, startDistance: 3, trials: 0 })).toEqual(normalizeSettings({}));
  });
});
