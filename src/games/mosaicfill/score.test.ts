import { describe, expect, it } from 'vitest';
import { computeScore, parSec, puzzlePoints, score, scoringRules, settingsMultiplier, speedBonus } from './score';
import { DEFAULT_SETTINGS } from './settings';

describe('mosaic fill score', () => {
  it('pays per puzzle by piece count and for time under par', () => {
    expect(puzzlePoints(5)).toBe(125);
    expect(parSec(5)).toBe(70);
    expect(speedBonus(5, 40)).toBe(60);
    expect(speedBonus(5, 90)).toBe(0);
    expect(computeScore(DEFAULT_SETTINGS, { solved: 3, speedPoints: 60 }).total).toBe(375 + 60);
  });
  it('scales by outline and turning', () => {
    const s = { ...DEFAULT_SETTINGS, size: 'large' as const, turning: 'flip' as const };
    expect(settingsMultiplier(s)).toBe(1.44);
    expect(computeScore(s, { solved: 1, speedPoints: 0 }).total).toBe(180);
  });
  it('reads outcome stats and lists rules', () => {
    expect(score(DEFAULT_SETTINGS, { result: 'won', stats: { solved: 1, speedPoints: 10 } } as never).total).toBe(135);
    expect(scoringRules(DEFAULT_SETTINGS)[1]).toContain('70 s');
  });
});
