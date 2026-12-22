import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('collision course score', () => {
  it('gives 10 per exit and takes 25 per collision', () => {
    const r = computeScore(normalizeSettings({}), { exits: 30, collisions: 2 });
    expect(r.parts.map((p) => p.points)).toEqual([300, -50]);
    expect(r.total).toBe(250);
  });
  it('applies the speed multiplier and never goes below zero', () => {
    expect(computeScore(normalizeSettings({ speed: 'fast' }), { exits: 10, collisions: 0 }).total).toBe(130);
    expect(computeScore(normalizeSettings({ speed: 'slow' }), { exits: 10, collisions: 0 }).total).toBe(80);
    expect(computeScore(normalizeSettings({}), { exits: 1, collisions: 3 }).total).toBe(0);
  });
  it('reads finish stats', () => {
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { exits: 5, collisions: 1, safeRate: '71%' } }).total).toBe(25);
    expect(scoringRules(normalizeSettings({})).length).toBe(4);
  });
});
