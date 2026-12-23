import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('word starts score', () => {
  it('is the sum of word points', () => {
    expect(computeScore({ points: 420, words: 12 }).total).toBe(420);
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { points: 70, words: 2, longest: '—' } }).total).toBe(70);
    expect(scoringRules(normalizeSettings({}))[0]).toContain('6 letters 40');
  });
});
