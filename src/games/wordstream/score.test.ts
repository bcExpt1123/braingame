import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { DEFAULT_SETTINGS } from './settings';

describe('score', () => {
  it('is words per minute × share right', () => {
    expect(computeScore({ wpm: 300, right: 8, questions: 9 }).total).toBe(267);
    expect(computeScore({ wpm: 600, right: 3, questions: 9 }).total).toBe(200);
    expect(computeScore({ wpm: 250, right: 9, questions: 9 }).total).toBe(250);
  });

  it('is 0 without questions and caps the speed', () => {
    expect(computeScore({ wpm: 300, right: 0, questions: 0 }).total).toBe(0);
    expect(computeScore({ wpm: 5000, right: 3, questions: 3 }).total).toBe(1000);
  });

  it('reads the outcome stats', () => {
    expect(score(DEFAULT_SETTINGS, { result: 'won', stats: { wpm: 350, right: 6, questions: 9 } } as never).total).toBe(233);
  });

  it('explains the adaptive rule only when it is on', () => {
    expect(scoringRules(DEFAULT_SETTINGS).join(' ')).toMatch(/one step faster/);
    expect(scoringRules({ ...DEFAULT_SETTINGS, adaptive: false }).join(' ')).toMatch(/stays the same/);
  });
});
