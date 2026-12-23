import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules, settingsMultiplier } from './score';
import { DEFAULT_SETTINGS } from './settings';

describe('harbor route score', () => {
  it('pays per harbor and per spare move, minus catches', () => {
    expect(computeScore(DEFAULT_SETTINGS, { solved: 4, spareMoves: 5, caught: 2 }).total).toBe(240 + 50 - 20);
  });
  it('scales by size, patrols and moves', () => {
    const s = { size: 'large' as const, patrols: 4, moves: 'tight' as const };
    expect(settingsMultiplier(s)).toBe(1.95);
    expect(computeScore(s, { solved: 1, spareMoves: 0, caught: 0 }).total).toBe(117);
  });
  it('reads outcome stats and lists rules', () => {
    expect(score(DEFAULT_SETTINGS, { result: 'won', stats: { solved: 1, spareMoves: 2, caught: 0 } } as never).total).toBe(80);
    expect(scoringRules(DEFAULT_SETTINGS)).toHaveLength(4);
  });
});
