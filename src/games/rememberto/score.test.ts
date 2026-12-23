import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { DEFAULT_SETTINGS } from './settings';

describe('remember to score', () => {
  it('adds reminders and cards, takes off false alarms', () => {
    expect(computeScore(DEFAULT_SETTINGS, { onTime: 3, cardsRight: 40, falseAlarms: 2 }).total).toBe(150 + 80 - 30);
  });
  it('scales by card speed', () => {
    expect(computeScore({ ...DEFAULT_SETTINGS, speed: 'fast' }, { onTime: 2, cardsRight: 0, falseAlarms: 0 }).total).toBe(115);
  });
  it('reads outcome stats and lists rules', () => {
    expect(score(DEFAULT_SETTINGS, { result: 'won', stats: { onTime: 1, cardsRight: 5, falseAlarms: 0 } } as never).total).toBe(60);
    expect(scoringRules(DEFAULT_SETTINGS)).toHaveLength(4);
  });
});
