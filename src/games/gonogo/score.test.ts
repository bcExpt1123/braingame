import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score } from './score';
import { normalizeSettings } from './settings';

const s = normalizeSettings({}); // 40 trials, 70% go, colors, normal → ×1
const perfect = { hits: 28, misses: 0, falseAlarms: 0, correctRejections: 12, medianRtMs: 500, won: true };

describe('go/no-go score', () => {
  it('par speed and no errors gives hits + holds', () => {
    expect(computeScore(s, perfect).total).toBe(28 * 30 + 12 * 50);
  });
  it('speed bonus is capped at +100% and −50% of the hit points', () => {
    expect(computeScore(s, { ...perfect, medianRtMs: 250 }).total).toBe(840 + 420 + 600);
    expect(computeScore(s, { ...perfect, medianRtMs: 0 }).total).toBe(1680 + 600);
    expect(computeScore(s, { ...perfect, medianRtMs: 2000 }).total).toBe(420 + 600);
  });
  it('takes 50 per false alarm and 10 per miss', () => {
    const r = computeScore(s, { ...perfect, hits: 25, misses: 3, correctRejections: 10, falseAlarms: 2 });
    expect(r.total).toBe(25 * 30 + 10 * 50 - 2 * 50 - 3 * 10);
    expect(r.parts.map((p) => p.label)).toEqual(['Taps on target', 'Speed bonus', 'Held back', 'False alarms', 'Missed targets']);
  });
  it('makes never tapping and always tapping poor strategies', () => {
    const never = computeScore(s, { hits: 0, misses: 28, falseAlarms: 0, correctRejections: 12, medianRtMs: 0, won: true }).total;
    const always = computeScore(s, { hits: 28, misses: 0, falseAlarms: 12, correctRejections: 0, medianRtMs: 300, won: true }).total;
    const good = computeScore(s, { ...perfect, falseAlarms: 2, correctRejections: 10, medianRtMs: 420 }).total;
    expect(never).toBe(320);
    expect(always).toBeLessThan(good);
    expect(never).toBeLessThan(good / 3);
  });
  it('applies the difficulty multiplier', () => {
    const hard = normalizeSettings({ goPct: 80, set: 'shapes', speed: 'fast' });
    expect(difficultyMultiplier(hard)).toBe(1.52);
    expect(difficultyMultiplier(normalizeSettings({ speed: 'slow' }))).toBe(0.9);
  });
  it('gives no speed bonus for an unfinished round and reads finish stats', () => {
    expect(computeScore(s, { ...perfect, won: false, medianRtMs: 1 }).total).toBe(1440);
    expect(score(s, { result: 'won', durationMs: 1, stats: { hits: 0, misses: 0, falseAlarms: 0, correctRejections: 3, medianRtMs: '—' } }).total).toBe(150);
  });
});
