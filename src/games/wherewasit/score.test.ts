import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { DEFAULT_SETTINGS } from './settings';

describe('score', () => {
  it('is the points earned over the rounds', () => {
    expect(computeScore({ points: 212, right: 20, placed: 25 }).total).toBe(212);
    expect(score(DEFAULT_SETTINGS, { result: 'won', stats: { points: 88, right: 9, placed: 11 } } as never).total).toBe(88);
  });

  it('explains grid and free scoring', () => {
    expect(scoringRules(DEFAULT_SETTINGS)[0]).toMatch(/own square/);
    expect(scoringRules({ ...DEFAULT_SETTINGS, layout: 'free' })[0]).toMatch(/how close/);
  });
});
