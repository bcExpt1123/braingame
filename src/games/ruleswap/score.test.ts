import { describe, expect, it } from 'vitest';
import { computeScore, score, speedBonus } from './score';
import { normalizeSettings } from './settings';

describe('rule swap score', () => {
  it('gives a speed bonus that falls from 10 to 0', () => {
    expect(speedBonus(400)).toBe(10);
    expect(speedBonus(1300)).toBe(5);
    expect(speedBonus(2500)).toBe(0);
  });
  it('adds right matches and bonus, takes errors, and scales hidden cues', () => {
    expect(computeScore(normalizeSettings({}), { correct: 30, errors: 4, speedBonus: 200 }).total).toBe(740);
    expect(computeScore(normalizeSettings({ cue: 'hidden' }), { correct: 30, errors: 4, speedBonus: 200 }).total).toBe(925);
  });
  it('reads finish stats', () => {
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { correct: 2, errors: 1, speedBonus: 15, medianMs: '—' } }).total).toBe(40);
  });
});
