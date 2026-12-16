import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score } from './score';
import { normalizeSettings } from './settings';

const hue = normalizeSettings({ type: 'hue' }); // ×1

describe('shade spotter score', () => {
  it('sums the points of the tiles found', () => {
    const r = computeScore(hue, { found: 12, points: 540, wrongTaps: 0 });
    expect(r.total).toBe(540);
    expect(r.parts.map((p) => p.label)).toEqual(['Tiles found']);
    expect(r.multiplier).toBeUndefined();
  });
  it('lists wrong taps as a time penalty, not points', () => {
    const r = computeScore(hue, { found: 12, points: 540, wrongTaps: 3 });
    expect(r.total).toBe(540);
    expect(r.parts[1]).toEqual({ label: 'Wrong taps', detail: '3 × −2 s on the clock', points: 0 });
  });
  it('applies ×1.1 for mixed, but not in the lightness-only mode', () => {
    expect(difficultyMultiplier(normalizeSettings({ type: 'mixed' }))).toBe(1.1);
    expect(difficultyMultiplier(normalizeSettings({ type: 'mixed', lightnessOnly: true }))).toBe(1);
    expect(computeScore(normalizeSettings({ type: 'mixed' }), { found: 10, points: 500, wrongTaps: 0 }).total).toBe(550);
  });
  it('reads finish stats', () => {
    expect(score(hue, { result: 'won', durationMs: 60_000, stats: { found: 9, points: 300, wrongTaps: 1, medianRtMs: '—' } }).total).toBe(300);
    expect(score(hue, { result: 'won', durationMs: 60_000, stats: {} }).total).toBe(0);
  });
});
