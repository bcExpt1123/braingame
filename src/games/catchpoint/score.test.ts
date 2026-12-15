import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score } from './score';
import { normalizeSettings } from './settings';

const s = normalizeSettings({ speedChanges: false }); // short cover, steady → ×1

describe('catch point score', () => {
  it('is the sum of trial points, with zero lines for far-off presses and misses', () => {
    const r = computeScore(s, { points: 1234, hits: 18, off: 1, misses: 1, avgErrorMs: 52 });
    expect(r.total).toBe(1234);
    expect(r.parts.map((p) => p.label)).toEqual(['Timing', 'Too far off', 'No press']);
    expect(r.parts[0].detail).toBe('18 on time · average error 52 ms');
  });
  it('applies cover and speed-change multipliers', () => {
    expect(difficultyMultiplier(normalizeSettings({ cover: 'long', speedChanges: true }))).toBe(1.38);
    expect(difficultyMultiplier(normalizeSettings({ cover: 'long', speedChanges: false }))).toBe(1.2);
    expect(difficultyMultiplier(normalizeSettings({}))).toBe(1.15);
    expect(computeScore(normalizeSettings({ cover: 'long', speedChanges: false }), { points: 1000, hits: 10, off: 0, misses: 0, avgErrorMs: 0 }).total).toBe(1200);
  });
  it('reads finish stats, including "—" when nothing was pressed', () => {
    expect(score(s, { result: 'won', durationMs: 60_000, stats: { points: 0, hits: 0, off: 0, misses: 10, avgErrorMs: '—' } }).total).toBe(0);
    expect(score(s, { result: 'won', durationMs: 60_000, stats: { points: 870, hits: 10, off: 0, misses: 0, avgErrorMs: 39 } }).total).toBe(870);
  });
});
