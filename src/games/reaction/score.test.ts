import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, parMs, score } from './score';
import { normalizeSettings } from './settings';

const simple = normalizeSettings({}); // simple, 20 trials → ×1, par 300 ms
const perfect = { hits: 20, wrong: 0, misses: 0, falseStarts: 0, medianRtMs: 300, won: true };

describe('reaction lights score', () => {
  it('par speed and no errors gives 30 per hit', () => {
    expect(computeScore(simple, perfect).total).toBe(600);
  });
  it('speed bonus is capped at +100% and −50% of the hit points', () => {
    expect(computeScore(simple, { ...perfect, medianRtMs: 225 }).total).toBe(600 + 150);
    expect(computeScore(simple, { ...perfect, medianRtMs: 0 }).total).toBe(1200);
    expect(computeScore(simple, { ...perfect, medianRtMs: 2000 }).total).toBe(300);
  });
  it('takes 20 per false start, 30 per wrong light and 10 per miss', () => {
    const r = computeScore(simple, { ...perfect, hits: 16, wrong: 2, misses: 2, falseStarts: 3 });
    expect(r.total).toBe(16 * 30 - 3 * 20 - 2 * 30 - 2 * 10);
    expect(r.parts.map((p) => p.label)).toEqual(['Right presses', 'Speed bonus', 'False starts', 'Wrong lights', 'Missed']);
  });
  it('raises par and the multiplier with more lights', () => {
    expect(parMs(simple)).toBe(300);
    const four = normalizeSettings({ mode: 'choice', choices: 4 });
    expect(parMs(four)).toBe(500);
    expect(difficultyMultiplier(four)).toBe(1.3);
    expect(difficultyMultiplier(normalizeSettings({ mode: 'simple', choices: 4 }))).toBe(1);
    expect(computeScore(four, { ...perfect, medianRtMs: 500 }).total).toBe(Math.round(600 * 1.3));
  });
  it('gives no speed bonus for an unfinished round and reads finish stats', () => {
    expect(computeScore(simple, { ...perfect, won: false, medianRtMs: 1 }).total).toBe(600);
    expect(score(simple, { result: 'won', durationMs: 1, stats: { hits: 0, wrong: 0, misses: 3, falseStarts: 1, medianRtMs: '—' } }).total).toBe(0);
  });
});
