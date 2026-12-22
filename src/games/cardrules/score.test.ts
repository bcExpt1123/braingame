import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score } from './score';
import { normalizeSettings } from './settings';

describe('card rules score', () => {
  it('adds presses and holds, takes false presses and misses', () => {
    const r = computeScore(normalizeSettings({}), { hits: 10, correctRejections: 20, falseAlarms: 2, misses: 3 });
    expect(r.parts.map((p) => p.points)).toEqual([200, 200, -40, -30]);
    expect(r.total).toBe(330);
  });
  it('scales with difficulty', () => {
    expect(difficultyMultiplier(normalizeSettings({}))).toBe(1);
    expect(difficultyMultiplier(normalizeSettings({ switchEvery: 'often', features: 'all', speed: 'fast' }))).toBe(1.73);
    expect(difficultyMultiplier(normalizeSettings({ switchEvery: 'rarely', features: 'color', speed: 'slow' }))).toBe(0.69);
    expect(score(normalizeSettings({ speed: 'fast' }), { result: 'won', durationMs: 1, stats: { hits: 2, correctRejections: 0, falseAlarms: 0, misses: 0, medianRtMs: '—' } }).total).toBe(50);
  });
});
