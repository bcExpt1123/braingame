import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({ grid: 4, rotation: 'quarter' }); // ×1

describe('turned map score', () => {
  it('gives 10 per right item and 10 per perfect round', () => {
    const r = computeScore(base, { correct: 30, items: 40, perfectRounds: 4 });
    expect(r.total).toBe(340);
    expect(r.parts.map((p) => p.label)).toEqual(['Items put back right', 'Perfect rounds']);
    expect(r.multiplier).toBeUndefined();
  });
  it('leaves out the perfect line when there are none', () => {
    expect(computeScore(base, { correct: 0, items: 20, perfectRounds: 0 }).parts).toHaveLength(1);
  });
  it('multiplies by rotation and grid size', () => {
    expect(difficultyMultiplier(normalizeSettings({ grid: 5, rotation: 'quarter' }))).toBe(1.15);
    expect(difficultyMultiplier(normalizeSettings({ grid: 4, rotation: 'any' }))).toBe(1.3);
    expect(difficultyMultiplier(normalizeSettings({ grid: 6, rotation: 'any' }))).toBe(1.69);
    expect(computeScore(normalizeSettings({ grid: 6, rotation: 'any' }), { correct: 10, items: 10, perfectRounds: 0 }).total).toBe(169);
  });
  it('reads finish stats', () => {
    expect(score(base, { result: 'won', durationMs: 60_000, stats: { correct: 12, items: 20, perfectRounds: 2, accuracy: 60 } }).total).toBe(140);
  });
});
