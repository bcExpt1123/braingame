import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const plain = normalizeSettings({ groups: 2 }); // coins, normal, 2 groups: ×1

describe('best deal score', () => {
  it('gives 50 per right pick plus the speed bonus', () => {
    const r = computeScore(plain, { correct: 12, speedBonus: 300 });
    expect(r.parts.map((p) => p.points)).toEqual([600, 300]);
    expect(r.total).toBe(900);
    expect(r.multiplier).toBeUndefined();
  });
  it('multiplies for closeness, kind and three groups', () => {
    expect(difficultyMultiplier(normalizeSettings({}))).toBe(1.2);
    expect(difficultyMultiplier(normalizeSettings({ closeness: 'hard', kind: 'tags', groups: 3 }))).toBe(1.72);
    expect(difficultyMultiplier(normalizeSettings({ closeness: 'easy', groups: 2 }))).toBe(0.8);
  });
  it('reads finish stats and states the time limit and multiplier', () => {
    expect(score(plain, { result: 'won', durationMs: 1, stats: { correct: 3, speedBonus: 40 } }).total).toBe(190);
    const rules = scoringRules(normalizeSettings({})).join(' ');
    expect(rules).toContain('11.6 s this round');
    expect(rules).toContain('this round: ×1.2');
  });
});
