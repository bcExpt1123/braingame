import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('beat keeper score', () => {
  it('sums hit points and applies the timing multiplier', () => {
    expect(computeScore(normalizeSettings({}), { points: 600, hits: 35 }).total).toBe(600);
    expect(computeScore(normalizeSettings({ tolerance: 'tight' }), { points: 600, hits: 35 }).total).toBe(780);
    expect(computeScore(normalizeSettings({ tolerance: 'loose' }), { points: 600, hits: 35 }).total).toBe(480);
  });
  it('reads finish stats and explains the window', () => {
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { points: 77, hits: 4, medianErrMs: '—' } }).total).toBe(77);
    expect(scoringRules(normalizeSettings({}))[1]).toContain('15 at 55 ms');
  });
});
