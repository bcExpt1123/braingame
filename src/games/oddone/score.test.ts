import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, parMs, score } from './score';
import { normalizeSettings } from './settings';

const s = normalizeSettings({ rounds: 10, grid: 5, kind: 'color' }); // ×1, par 3 s
const all = { found: 10, stepSum: 45, wrongTaps: 0, medianRtMs: 3000, won: true }; // 300 + 450

describe('odd one out score', () => {
  it('gives more points for later rounds', () => {
    expect(parMs(s)).toBe(3000);
    expect(computeScore(s, all).total).toBe(750);
  });
  it('speed bonus is capped at +100% and −50%', () => {
    expect(computeScore(s, { ...all, medianRtMs: 1500 }).total).toBe(750 + 375);
    expect(computeScore(s, { ...all, medianRtMs: 0 }).total).toBe(1500);
    expect(computeScore(s, { ...all, medianRtMs: 20000 }).total).toBe(375);
  });
  it('takes 20 per wrong tap', () => {
    const r = computeScore(s, { ...all, wrongTaps: 3 });
    expect(r.total).toBe(690);
    expect(r.parts.at(-1)?.label).toBe('Wrong taps');
  });
  it('applies the difficulty multiplier', () => {
    expect(difficultyMultiplier(normalizeSettings({ grid: 6, kind: 'mixed' }))).toBe(1.26); // 1.15 × 1.1 = 1.2649… in floating point
    expect(difficultyMultiplier(normalizeSettings({ grid: 4, kind: 'size' }))).toBe(0.9);
  });
  it('gives no speed bonus for an unfinished game and reads finish stats', () => {
    expect(computeScore(s, { ...all, won: false, medianRtMs: 1 }).total).toBe(750);
    expect(score(s, { result: 'won', durationMs: 1, stats: { found: 10, stepSum: 45, wrongTaps: 0, medianRtMs: 3000, finestColor: '3 pts lightness' } }).total).toBe(750);
  });
});
