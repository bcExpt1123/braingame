import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({ speed: 'slow', frequency: 'low' }); // ×1

describe('drive & spot score', () => {
  it('adds catches and driving, takes off wrong taps and exits', () => {
    const r = computeScore(base, { caught: 10, onRoadPct: 92, wrong: 2, exits: 3 });
    expect(r.total).toBe(150 + 92 - 20 - 15);
    expect(r.parts.map((p) => p.label)).toEqual(['Signs caught', 'Driving', 'Wrong taps', 'Off the road']);
    expect(r.multiplier).toBeUndefined();
  });
  it('never goes below 0', () => {
    expect(computeScore(base, { caught: 0, onRoadPct: 10, wrong: 8, exits: 9 }).total).toBe(0);
  });
  it('multiplies by speed and sign frequency, without the speed part when capped', () => {
    const s = normalizeSettings({ speed: 'fast', frequency: 'high' });
    expect(difficultyMultiplier(s)).toBe(1.75);
    expect(difficultyMultiplier(s, true)).toBe(1.25);
    expect(difficultyMultiplier(normalizeSettings({ speed: 'medium', frequency: 'medium' }))).toBe(1.32);
    expect(computeScore(s, { caught: 4, onRoadPct: 40, wrong: 0, exits: 0 }).total).toBe(175);
    expect(computeScore(s, { caught: 4, onRoadPct: 40, wrong: 0, exits: 0, capped: true }).multiplier?.label).toMatch(/capped/);
  });
  it('reads finish stats', () => {
    const r = score(base, { result: 'won', durationMs: 60_000, stats: { caught: 6, onRoadPct: 100, wrong: 1, exits: 0, medianCatchMs: '—', speedCapped: 'no' } });
    expect(r.total).toBe(180);
    const capped = score(normalizeSettings({ speed: 'fast' }), { result: 'won', durationMs: 60_000, stats: { caught: 0, onRoadPct: 100, wrong: 0, exits: 0, speedCapped: 'yes' } });
    expect(capped.total).toBe(110);
  });
});
