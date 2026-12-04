import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({}); // 4×4, 120 s, 4+ letters → ×1

describe('letter grab score', () => {
  it('adds word points and 5 per percent of words found', () => {
    const r = computeScore(base, { found: 6, points: 330, coverage: 25 });
    expect(r.parts.map((p) => p.points)).toEqual([330, 125]);
    expect(r.total).toBe(455);
    expect(r.multiplier).toBeUndefined();
  });
  it('scales by time, grid size and shortest word', () => {
    expect(difficultyMultiplier(normalizeSettings({ durationSec: 60 }))).toBe(1.3);
    expect(difficultyMultiplier(normalizeSettings({ size: 5, durationSec: 180 }))).toBe(0.77);
    expect(difficultyMultiplier(normalizeSettings({ minLength: 5, durationSec: 90 }))).toBe(1.26);
    expect(computeScore(normalizeSettings({ durationSec: 60 }), { found: 2, points: 100, coverage: 10 }).total).toBe(195);
  });
  it('scores nothing for nothing and reads finish stats', () => {
    expect(computeScore(base, { found: 0, points: 0, coverage: 0 }).total).toBe(0);
    expect(score(base, { result: 'won', durationMs: 120000, stats: { found: 3, points: 160, coverage: 15, longest: 'garden' } }).total).toBe(235);
  });
  it('lists only the word lengths that count and this round’s multiplier', () => {
    const rules = scoringRules(normalizeSettings({ minLength: 5 })).join(' ');
    expect(rules).toContain('5 letters 60');
    expect(rules).not.toContain('4 letters');
    expect(rules).toContain('this round: ×1.1 in all');
  });
});
