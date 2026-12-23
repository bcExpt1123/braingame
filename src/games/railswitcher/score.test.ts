import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules, settingsMultiplier } from './score';
import { DEFAULT_SETTINGS } from './settings';

describe('rail switcher score', () => {
  it('pays per train home, minus wrong stations', () => {
    expect(computeScore(DEFAULT_SETTINGS, { delivered: 20, wrong: 3 }).total).toBe(400 - 30);
  });
  it('scales by stations and speed', () => {
    const s = { ...DEFAULT_SETTINGS, stations: 8, speed: 'fast' as const };
    expect(settingsMultiplier(s)).toBe(1.74);
    expect(computeScore(s, { delivered: 10, wrong: 0 }).total).toBe(348);
  });
  it('reads outcome stats and lists rules', () => {
    expect(score(DEFAULT_SETTINGS, { result: 'won', stats: { delivered: 2, wrong: 1 } } as never).total).toBe(30);
    expect(scoringRules(DEFAULT_SETTINGS)).toHaveLength(3);
  });
});
