import { describe, expect, it } from 'vitest';
import { computeScore, pointsPerPuzzle, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('clue lineup score', () => {
  it('pays 20 per item for each solved puzzle, minus wrong checks', () => {
    const r = computeScore(normalizeSettings({ items: 5, clues: 'basic' }), { solved: 3, wrongChecks: 2 });
    expect(r.parts.map((p) => p.points)).toEqual([300, -30]);
    expect(r.total).toBe(270);
    expect(pointsPerPuzzle(7)).toBe(140);
  });
  it('rewards all clue types and never goes below 0', () => {
    expect(computeScore(normalizeSettings({ items: 4, clues: 'all' }), { solved: 1, wrongChecks: 0 }).total).toBe(96);
    expect(score(normalizeSettings({}), { durationMs: 1, stats: { solved: 0, wrongChecks: 4 } }).total).toBe(0);
  });
  it('states the rules and falls back to defaults', () => {
    expect(scoringRules(normalizeSettings({ items: 6 })).join(' ')).toContain('120 with 6 items');
    expect(normalizeSettings({ items: 9, clues: 'odd', puzzles: 4 })).toEqual(normalizeSettings({}));
  });
});
