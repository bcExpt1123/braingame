import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({}); // 3 lanes → ×1

describe('lane dodger score', () => {
  it('adds distance and near misses and takes off hits', () => {
    const r = computeScore(base, { meters: 800, nearMisses: 6, hits: 2 });
    expect(r.parts.map((p) => p.points)).toEqual([800, 60, -60]);
    expect(r.total).toBe(800);
    expect(r.multiplier).toBeUndefined();
  });
  it('multiplies by lanes', () => {
    expect(computeScore(normalizeSettings({ lanes: 5 }), { meters: 500, nearMisses: 0, hits: 0 }).total).toBe(600);
    expect(computeScore(normalizeSettings({ lanes: 4 }), { meters: 500, nearMisses: 0, hits: 0 }).total).toBe(550);
  });
  it('never goes below zero and reads finish stats', () => {
    expect(computeScore(base, { meters: 10, nearMisses: 0, hits: 5 }).total).toBe(0);
    expect(score(base, { result: 'won', durationMs: 60_000, stats: { meters: 700, nearMisses: 3, hits: 1, medianSpareMs: '—' } }).total).toBe(700);
  });
  it('states this run’s multiplier in the rules', () => {
    expect(scoringRules(normalizeSettings({ lanes: 5 })).join(' ')).toContain('this run: ×1.2');
  });
});
