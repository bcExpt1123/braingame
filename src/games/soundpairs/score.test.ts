import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('score', () => {
  const s = normalizeSettings({ grid: '3x4' });
  it('pays per pair and adds an efficiency bonus under par on a finished board', () => {
    expect(computeScore(s, { pairs: 6, flips: 16, won: true }).total).toBe(300 + 8 * 10);
    expect(computeScore(s, { pairs: 6, flips: 30, won: true }).total).toBe(300);
    expect(computeScore(s, { pairs: 3, flips: 6, won: false }).total).toBe(150);
  });
  it('reads stats from the outcome', () => {
    expect(score(s, { result: 'won', durationMs: 1, stats: { pairs: 6, flips: 20 } }).total).toBe(340);
    expect(scoringRules(s)[1]).toContain('24');
  });
});
