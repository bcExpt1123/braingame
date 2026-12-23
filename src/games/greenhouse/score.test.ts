import { describe, expect, it } from 'vitest';
import { computeScore, roundMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('greenhouse score', () => {
  it('adds bloom points and takes off lost plants', () => {
    const r = computeScore(normalizeSettings({}), { blooms: 6, bloomPoints: 420, drowned: 1, wilted: 2 });
    expect(r.parts.map((p) => p.points)).toEqual([420, -90]);
    expect(r.total).toBe(330);
  });
  it('scales by pots, speed and band', () => {
    expect(roundMultiplier(normalizeSettings({ pots: 5, speed: 'fast', band: 'narrow' }))).toBe(2.1);
    expect(computeScore(normalizeSettings({ pots: 2, speed: 'slow', band: 'wide' }), { blooms: 1, bloomPoints: 100, drowned: 0, wilted: 0 }).total).toBe(58);
  });
  it('reads stats, never goes below 0 and falls back to defaults', () => {
    expect(score(normalizeSettings({}), { durationMs: 1, stats: { blooms: 0, bloomPoints: 0, drowned: 3, wilted: 0 } }).total).toBe(0);
    expect(scoringRules(normalizeSettings({ pots: 4 })).join(' ')).toContain('Yours: ×1.2');
    expect(normalizeSettings({ pots: 6, durationSec: 30, speed: 'x', band: 'y' })).toEqual(normalizeSettings({}));
  });
});
