import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules, trialPoints } from './score';
import { normalizeSettings } from './settings';

describe('wide view score', () => {
  it('gives more for shorter flashes', () => {
    expect(trialPoints(250)).toBe(26);
    expect(trialPoints(100)).toBe(50);
    expect(trialPoints(20)).toBe(210);
  });
  it('multiplies by 1.3 with distractors', () => {
    expect(computeScore(normalizeSettings({}), { points: 500, correct: 15 }).total).toBe(500);
    expect(computeScore(normalizeSettings({ distractors: true }), { points: 500, correct: 15 }).total).toBe(650);
  });
  it('reads finish stats and explains the mode', () => {
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { points: 99, correct: 3, bestMs: '—' } }).total).toBe(99);
    expect(scoringRules(normalizeSettings({ mode: 'fixed', flashMs: 150 })).join(' ')).toContain('every flash lasts 150 ms');
  });
});
