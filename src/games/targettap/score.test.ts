import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score } from './score';
import { normalizeSettings } from './settings';

const s = normalizeSettings({}); // large, no decoys → ×1
const base = { hits: 40, centerPct: 50, peakLevel: 1, decoyHits: 0, emptyTaps: 0, expired: 0 };

describe('target tap score', () => {
  it('gives 20 per hit plus a center bonus', () => {
    const r = computeScore(s, base);
    expect(r.total).toBe(800 + 200);
    expect(r.parts.map((p) => p.label)).toEqual(['Hits', 'Center bonus']);
  });
  it('adds 30 per level above 1 and takes penalties', () => {
    const r = computeScore(s, { ...base, peakLevel: 6, decoyHits: 2, emptyTaps: 3, expired: 4 });
    expect(r.total).toBe(800 + 200 + 150 - 60 - 15 - 20);
    expect(r.parts.map((p) => p.label)).toEqual(['Hits', 'Center bonus', 'Level bonus', 'Decoys hit', 'Missed taps', 'Targets let go']);
  });
  it('makes tapping everywhere a poor strategy', () => {
    const spam = computeScore(s, { ...base, hits: 45, centerPct: 20, emptyTaps: 200 }).total;
    const careful = computeScore(s, { ...base, hits: 40, centerPct: 60, emptyTaps: 5 }).total;
    expect(spam).toBeLessThan(careful);
  });
  it('applies size and decoy multipliers', () => {
    expect(difficultyMultiplier(normalizeSettings({ size: 'small', decoys: true }))).toBe(1.43);
    expect(difficultyMultiplier(normalizeSettings({ size: 'medium' }))).toBe(1.15);
    expect(computeScore(normalizeSettings({ size: 'small' }), base).total).toBe(1300);
  });
  it('reads finish stats, including "—" for no hits, and never goes below 0', () => {
    expect(score(s, { result: 'won', durationMs: 30000, stats: { hits: 0, centerPct: '—', peakLevel: 1, decoyHits: 0, emptyTaps: 9, expired: 4 } }).total).toBe(0);
    expect(score(s, { result: 'won', durationMs: 30000, stats: { hits: 10, centerPct: 40, peakLevel: 2, decoyHits: 0, emptyTaps: 0, expired: 0 } }).total).toBe(200 + 40 + 30);
  });
});
