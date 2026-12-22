import { describe, expect, it } from 'vitest';
import { computeScore, multiplierFor, score, scoringRules } from './score';
import { DEFAULT_SETTINGS } from './settings';

describe('score', () => {
  it('scores 10 per detail with delay and length multipliers', () => {
    expect(computeScore({ ...DEFAULT_SETTINGS, delayS: 0, length: 'short' }, { right: 7, questions: 8 }).total).toBe(70);
    expect(multiplierFor({ ...DEFAULT_SETTINGS, delayS: 60, length: 'long' })).toBe(1.92);
    expect(computeScore({ ...DEFAULT_SETTINGS, delayS: 30, length: 'medium' }, { right: 10, questions: 12 }).total).toBe(143);
  });

  it('reads the outcome stats', () => {
    expect(score({ ...DEFAULT_SETTINGS, delayS: 0, length: 'short' }, { result: 'won', stats: { right: 5, questions: 8 } } as never).total).toBe(50);
  });

  it('says reading time is not scored', () => {
    expect(scoringRules(DEFAULT_SETTINGS).join(' ')).toMatch(/not scored/);
  });
});
