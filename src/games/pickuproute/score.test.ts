import { describe, expect, it } from 'vitest';
import { computeScore, puzzlePoints, score, scoringRules, settingsMultiplier } from './score';
import { DEFAULT_SETTINGS } from './settings';

describe('pickup route score', () => {
  it('pays per puzzle by item count, plus fuel left, minus restarts', () => {
    expect(puzzlePoints(4)).toBe(100);
    expect(computeScore(DEFAULT_SETTINGS, { solved: 5, fuelLeft: 7, resets: 2 }).total).toBe(500 + 70 - 30);
  });
  it('scales by map size and fuel slack', () => {
    const s = { ...DEFAULT_SETTINGS, size: 'large' as const, slack: 'tight' as const };
    expect(settingsMultiplier(s)).toBe(1.63);
    expect(computeScore(s, { solved: 1, fuelLeft: 0, resets: 0 }).total).toBe(163);
  });
  it('reads outcome stats and lists rules', () => {
    expect(score(DEFAULT_SETTINGS, { result: 'won', stats: { solved: 2, fuelLeft: 3, resets: 0 } } as never).total).toBe(230);
    expect(scoringRules(DEFAULT_SETTINGS)[0]).toContain('100');
  });
});
