import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier } from './score';
import { normalizeSettings } from './settings';

const s = normalizeSettings({});
const base = { cells: 25, found: 25, errors: 0, durationMs: 30_000, won: true };

describe('schulte score', () => {
  it('par time gives the base', () => {
    expect(computeScore(s, base).total).toBe(500);
  });
  it('speed bonus and cap', () => {
    expect(computeScore(s, { ...base, durationMs: 15_000 }).total).toBe(750);
    expect(computeScore(s, { ...base, durationMs: 0 }).total).toBe(1000);
    expect(computeScore(s, { ...base, durationMs: 999_000 }).total).toBe(250);
  });
  it('subtracts wrong taps', () => {
    expect(computeScore(s, { ...base, errors: 4 }).total).toBe(440);
  });
  it('multiplies by difficulty', () => {
    const hard = normalizeSettings({ content: 'alternating', shuffle: true, markFound: false });
    expect(difficultyMultiplier(hard)).toBe(2.15);
    expect(computeScore(hard, base).total).toBe(1075);
  });
  it('no speed bonus when stopped early', () => {
    expect(computeScore(s, { ...base, found: 10, won: false, durationMs: 1 }).total).toBe(200);
  });
});
