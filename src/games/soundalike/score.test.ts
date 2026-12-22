import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({}); // normal speed → ×1

describe('sound alike score', () => {
  it('weighs right answers by the pair’s difficulty', () => {
    const r = computeScore(base, { easy: 5, medium: 4, hard: 3 });
    expect(r.parts.map((p) => p.points)).toEqual([50, 60, 60]);
    expect(r.total).toBe(170);
    expect(r.multiplier).toBeUndefined();
  });
  it('multiplies by playback speed', () => {
    expect(computeScore(normalizeSettings({ speed: 'fast' }), { easy: 0, medium: 0, hard: 10 }).total).toBe(240);
    expect(computeScore(normalizeSettings({ speed: 'slow' }), { easy: 10, medium: 0, hard: 0 }).total).toBe(90);
  });
  it('reads finish stats', () => {
    expect(score(base, { result: 'won', durationMs: 60_000, stats: { rightEasy: 1, rightMedium: 2, rightHard: 3, hardestPair: '—' } }).total).toBe(100);
    expect(score(base, { result: 'won', durationMs: 60_000, stats: {} }).total).toBe(0);
  });
  it('states this round’s multiplier in the rules', () => {
    expect(scoringRules(normalizeSettings({ speed: 'fast' })).join(' ')).toContain('this round: ×1.2');
  });
});
