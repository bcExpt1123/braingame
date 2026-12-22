import { describe, expect, it } from 'vitest';
import { computeScore, pickPoints, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('unique picks score', () => {
  it('rises with tray size', () => {
    expect(pickPoints(4)).toBe(20);
    expect(pickPoints(12)).toBe(60);
  });
  it('adds a bonus per cleared round', () => {
    const r = computeScore({ pickPoints: 340, picks: 20, cleared: 2 });
    expect(r.parts.map((p) => p.points)).toEqual([340, 200]);
    expect(r.total).toBe(540);
    expect(computeScore({ pickPoints: 0, picks: 0, cleared: 0 }).total).toBe(0);
  });
  it('reads finish stats', () => {
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { pickPoints: 90, picks: 6, cleared: 1 } }).total).toBe(190);
    expect(scoringRules(normalizeSettings({})).join(' ')).toContain('20 with 4 items');
  });
});
