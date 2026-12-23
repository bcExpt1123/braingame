import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('root builder score', () => {
  it('is the sum of word points', () => {
    expect(computeScore({ points: 640, words: 14 }).total).toBe(640);
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { points: 75, words: 1, longest: '—' } }).total).toBe(75);
    expect(scoringRules(normalizeSettings({}))[0]).toContain('75');
  });
});
