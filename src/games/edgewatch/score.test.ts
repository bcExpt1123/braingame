import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules, settingsMultiplier } from './score';
import { DEFAULT_SETTINGS } from './settings';

describe('edge watch score', () => {
  it('adds lights and speed, takes off false alarms', () => {
    const b = computeScore(DEFAULT_SETTINGS, { seen: 10, speedPoints: 60, falseAlarms: 2, centerShare: 1 });
    expect(b.total).toBe(200 + 60 - 30);
  });
  it('scales by the middle-task share and the settings', () => {
    const s = { ...DEFAULT_SETTINGS, brightness: 'faint' as const, distance: 'far' as const };
    expect(settingsMultiplier(s)).toBe(1.5);
    expect(computeScore(s, { seen: 10, speedPoints: 0, falseAlarms: 0, centerShare: 0.5 }).total).toBe(150);
  });
  it('never goes below zero and reads outcome stats', () => {
    expect(computeScore(DEFAULT_SETTINGS, { seen: 0, speedPoints: 0, falseAlarms: 5, centerShare: 1 }).total).toBe(0);
    expect(score(DEFAULT_SETTINGS, { result: 'won', stats: { seen: 3, speedPoints: 5, falseAlarms: 0, centerShare: 1 } } as never).total).toBe(65);
  });
  it('lists the rules', () => {
    expect(scoringRules(DEFAULT_SETTINGS).join(' ')).toContain('×1');
  });
});
