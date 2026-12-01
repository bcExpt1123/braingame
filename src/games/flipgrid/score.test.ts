import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score } from './score';
import { normalizeSettings } from './settings';

const easy5 = normalizeSettings({ size: 5, difficulty: 'easy' }); // ×1

describe('flip grid score', () => {
  it('gives the full amount when solved in the fewest moves', () => {
    expect(computeScore(easy5, { moves: 7, par: 7, hints: 0 }).total).toBe(25 * 20 + 25 * 30);
  });
  it('scales efficiency by fewest ÷ moves', () => {
    expect(computeScore(easy5, { moves: 14, par: 7, hints: 0 }).total).toBe(500 + 375);
    expect(computeScore(easy5, { moves: 70, par: 7, hints: 0 }).total).toBe(500 + 75);
  });
  it('charges for hints and never goes below 0', () => {
    const r = computeScore(easy5, { moves: 7, par: 7, hints: 2 });
    expect(r.total).toBe(1250 - 2 * 125);
    expect(r.parts.at(-1)?.label).toBe('Hints');
    expect(computeScore(easy5, { moves: 7, par: 7, hints: 20 }).total).toBe(0);
  });
  it('applies the difficulty multiplier', () => {
    expect(difficultyMultiplier(normalizeSettings({ pattern: 'square', difficulty: 'hard' }))).toBe(1.56);
    expect(difficultyMultiplier(normalizeSettings({ difficulty: 'medium' }))).toBe(1.15);
    expect(computeScore(normalizeSettings({ size: 3, difficulty: 'hard' }), { moves: 4, par: 4, hints: 0 }).total).toBe(Math.round(450 * 1.3));
  });
  it('reads finish stats', () => {
    expect(score(easy5, { result: 'won', durationMs: 1, stats: { moves: 10, par: 5, hints: 0, extraMoves: 5 } }).total).toBe(875);
  });
});
