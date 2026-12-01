import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score } from './score';
import { normalizeSettings } from './settings';

const s = normalizeSettings({ colors: 3 }); // 24 trials, 50% mismatch → multiplier 1
const base = { trials: 24, correct: 24, errors: 0, meanRtMs: 1000, interferenceMs: 150, won: true };

describe('stroop score', () => {
  it('par speed and par interference give the base', () => {
    expect(computeScore(s, base).total).toBe(1200);
  });
  it('speed bonus is capped at +100% and −50%', () => {
    expect(computeScore(s, { ...base, meanRtMs: 500 }).total).toBe(1800);
    expect(computeScore(s, { ...base, meanRtMs: 0 }).total).toBe(2400);
    expect(computeScore(s, { ...base, meanRtMs: 5000 }).total).toBe(600);
  });
  it('focus bonus grows as interference shrinks, never negative', () => {
    expect(computeScore(s, { ...base, interferenceMs: 0 }).total).toBe(1440);
    expect(computeScore(s, { ...base, interferenceMs: 75 }).total).toBe(1320);
    expect(computeScore(s, { ...base, interferenceMs: -40 }).total).toBe(1440);
    expect(computeScore(s, { ...base, interferenceMs: 400 }).total).toBe(1200);
    expect(computeScore(s, { ...base, interferenceMs: null }).parts.map((p) => p.label)).not.toContain('Focus bonus');
  });
  it('subtracts wrong answers', () => {
    expect(computeScore(s, { ...base, correct: 20, errors: 4 }).total).toBe(20 * 50 - 4 * 25);
  });
  it('applies the difficulty multiplier', () => {
    const hard = normalizeSettings({ colors: 6, mismatchPct: 75 });
    expect(difficultyMultiplier(hard)).toBe(1.5);
    expect(computeScore(hard, base).total).toBe(1800);
  });
  it('gives no bonuses for an unfinished round', () => {
    expect(computeScore(s, { ...base, correct: 5, won: false, meanRtMs: 1, interferenceMs: 0 }).total).toBe(250);
  });
  it('reads finish stats, treating "—" interference as unmeasured', () => {
    const r = score(s, { result: 'won', durationMs: 30_000, stats: { correct: 24, errors: 0, meanRtMs: 1000, interferenceMs: '—' } });
    expect(r.total).toBe(1200);
  });
});
