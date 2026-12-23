import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { DEFAULT_SETTINGS } from './settings';

describe('score', () => {
  it('is 50 × words per line × share right × pace', () => {
    expect(computeScore(DEFAULT_SETTINGS, { width: 4, right: 8, questions: 9 }).total).toBe(178);
    expect(computeScore({ ...DEFAULT_SETTINGS, pace: 'brisk' }, { width: 4, right: 9, questions: 9 }).total).toBe(250);
    expect(computeScore({ ...DEFAULT_SETTINGS, pace: 'relaxed' }, { width: 4, right: 9, questions: 9 }).total).toBe(160);
    expect(computeScore(DEFAULT_SETTINGS, { width: 4, right: 9, questions: 9 }).multiplier).toBeUndefined();
  });

  it('is 0 without questions and caps the width', () => {
    expect(computeScore(DEFAULT_SETTINGS, { width: 4, right: 0, questions: 0 }).total).toBe(0);
    expect(computeScore(DEFAULT_SETTINGS, { width: 20, right: 3, questions: 3 }).total).toBe(400);
  });

  it('reads the outcome stats', () => {
    expect(score(DEFAULT_SETTINGS, { result: 'won', stats: { width: 3.7, right: 6, questions: 9 } } as never).total).toBe(123);
  });

  it('explains the adaptive rule only when it is on', () => {
    expect(scoringRules(DEFAULT_SETTINGS).join(' ')).toMatch(/one word wider/);
    expect(scoringRules({ ...DEFAULT_SETTINGS, adaptive: false }).join(' ')).toMatch(/stays the same/);
  });
});
