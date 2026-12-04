import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({}); // 3 rules, change after 8 → ×1

describe('hidden rule score', () => {
  it('gives 20 per right sort and 40 per rule, and takes more for the old rule than for other mistakes', () => {
    const r = computeScore(base, { correct: 36, wrong: 12, perseverative: 4, categories: 3 });
    expect(r.parts.map((p) => p.points)).toEqual([720, 120, -120, -80]);
    expect(r.total).toBe(640);
    expect(r.multiplier).toBeUndefined();
  });
  it('multiplies for rules in play and how soon the rule changes', () => {
    expect(difficultyMultiplier(normalizeSettings({ attributes: 2 }))).toBe(0.85);
    expect(difficultyMultiplier(normalizeSettings({ switchAfter: 5 }))).toBe(1.2);
    expect(difficultyMultiplier(normalizeSettings({ switchAfter: 10, attributes: 2 }))).toBe(0.77);
  });
  it('never goes below zero and reads finish stats', () => {
    expect(computeScore(base, { correct: 0, wrong: 10, perseverative: 0, categories: 0 }).total).toBe(0);
    expect(score(base, { result: 'won', durationMs: 1, stats: { correct: 10, wrong: 1, perseverative: 1, categories: 1, toFirstCategory: '—' } }).total).toBe(210);
  });
  it('states this game’s multiplier in the rules', () => {
    expect(scoringRules(normalizeSettings({ switchAfter: 5 })).join(' ')).toContain('this game: ×1.2');
  });
});
