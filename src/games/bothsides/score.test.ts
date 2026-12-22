import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('both sides score', () => {
  const medium = normalizeSettings({ changeMs: 750 });
  it('adds catch points and takes 5 per false alarm', () => {
    const r = computeScore(medium, { hitPoints: 200, hits: 10, falseAlarms: 4 });
    expect(r.total).toBe(180);
    expect(r.multiplier).toBeUndefined();
  });
  it('never goes below 0', () => {
    expect(computeScore(medium, { hitPoints: 10, hits: 1, falseAlarms: 20 }).total).toBe(0);
  });
  it('scales with change speed', () => {
    expect(computeScore(normalizeSettings({ changeMs: 520 }), { hitPoints: 100, hits: 5, falseAlarms: 0 }).total).toBe(120);
    expect(computeScore(normalizeSettings({ changeMs: 1000 }), { hitPoints: 100, hits: 5, falseAlarms: 0 }).total).toBe(85);
  });
  it('reads the outcome stats', () => {
    expect(score(medium, { result: 'won', durationMs: 60000, stats: { hitPoints: 50, hits: 3, falseAlarms: 1 } }).total).toBe(45);
  });
  it('explains the rules', () => {
    expect(scoringRules(medium).join(' ')).toContain('×1');
  });
});

describe('settings', () => {
  it('falls back to defaults for bad values', () => {
    expect(normalizeSettings({ changeMs: 3, feature: 'smell', direction: 'up', roundS: 7, startLevel: 9 })).toEqual(normalizeSettings({}));
  });
});
