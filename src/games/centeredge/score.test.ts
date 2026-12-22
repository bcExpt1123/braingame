import { describe, expect, it } from 'vitest';
import { computeScore, score, trialPoints } from './score';
import { normalizeSettings } from './settings';

describe('center & edge score', () => {
  it('pays more for shorter flashes', () => {
    expect(trialPoints(250)).toBe(22);
    expect(trialPoints(100)).toBe(40);
    expect(trialPoints(32)).toBe(104);
  });
  it('multiplies with distractors', () => {
    expect(computeScore(normalizeSettings({ distractors: true }), { points: 100, correct: 4 }).total).toBe(125);
    expect(computeScore(normalizeSettings({ distractors: false }), { points: 100, correct: 4 }).total).toBe(100);
    expect(score(normalizeSettings({ distractors: false }), { result: 'won', durationMs: 1, stats: { points: 44, correct: 2 } }).total).toBe(44);
  });
});
