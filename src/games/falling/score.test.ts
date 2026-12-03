import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({}); // add & subtract, normal, 3 lives → ×1

describe('falling score', () => {
  it('adds base and early points and takes 10 per wrong answer', () => {
    const r = computeScore(base, { cleared: 12, basePoints: 200, earlyPoints: 90, wrong: 3 });
    expect(r.total).toBe(260);
    expect(r.parts.map((p) => p.label)).toEqual(['Drops cleared', 'Cleared high up', 'Wrong answers']);
    expect(r.multiplier).toBeUndefined();
  });
  it('never goes below zero', () => {
    expect(computeScore(base, { cleared: 0, basePoints: 0, earlyPoints: 0, wrong: 4 }).total).toBe(0);
  });
  it('multiplies for operations, speed and lives', () => {
    expect(difficultyMultiplier(normalizeSettings({ ops: 'mixed', speed: 'fast', lives: 1 }))).toBe(1.95);
    expect(difficultyMultiplier(normalizeSettings({ ops: 'add', speed: 'slow', lives: 5 }))).toBe(0.58);
    expect(computeScore(normalizeSettings({ ops: 'muldiv' }), { cleared: 1, basePoints: 100, earlyPoints: 0, wrong: 0 }).total).toBe(115);
  });
  it('reads finish stats', () => {
    expect(score(base, { result: 'won', durationMs: 1, stats: { cleared: 2, basePoints: 20, earlyPoints: 13, wrong: 1, meanTimeMs: '—' } }).total).toBe(23);
  });
  it('states this game’s multiplier in the rules', () => {
    expect(scoringRules(normalizeSettings({ speed: 'fast' })).join(' ')).toContain('this game: ×1.25');
  });
});
