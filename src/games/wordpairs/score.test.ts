import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { DEFAULT_SETTINGS } from './settings';

describe('score', () => {
  it('scores first-try answers and later ones', () => {
    expect(computeScore(DEFAULT_SETTINGS, { firstTry: 6, laterPoints: 15 }).total).toBe(135);
  });

  it('multiplies typed answers by 1.5', () => {
    const s = computeScore({ ...DEFAULT_SETTINGS, answer: 'type' }, { firstTry: 6, laterPoints: 15 });
    expect(s.total).toBe(203);
    expect(s.multiplier?.value).toBe(1.5);
  });

  it('reads the outcome stats', () => {
    expect(score(DEFAULT_SETTINGS, { result: 'won', stats: { firstTry: 4, laterPoints: 12 } } as never).total).toBe(92);
  });

  it('describes the direction and answer mode', () => {
    expect(scoringRules({ ...DEFAULT_SETTINGS, direction: 'both' }).join(' ')).toMatch(/forward and backward/);
    expect(scoringRules({ ...DEFAULT_SETTINGS, answer: 'type' }).join(' ')).toMatch(/×1.5/);
  });
});
