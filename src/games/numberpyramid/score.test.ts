import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { DEFAULT_SETTINGS } from './settings';

describe('score', () => {
  it('adds end points and the both-ends bonus, with the row-time multiplier', () => {
    const s = { ...DEFAULT_SETTINGS, rowMs: 400 };
    expect(computeScore(s, { endPoints: 120, bothRows: 6, ends: 14 }).total).toBe(150);
    expect(computeScore({ ...DEFAULT_SETTINGS, rowMs: 150 }, { endPoints: 100, bothRows: 0, ends: 10 }).total).toBe(130);
  });

  it('reads the outcome stats', () => {
    expect(score({ ...DEFAULT_SETTINGS, rowMs: 400 }, { result: 'won', stats: { endPoints: 50, bothRows: 2, ends: 6 } } as never).total).toBe(60);
  });

  it('names the row-time multiplier', () => {
    expect(scoringRules(DEFAULT_SETTINGS).join(' ')).toMatch(/×1.15/);
  });
});
