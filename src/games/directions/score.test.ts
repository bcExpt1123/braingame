import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const easy = normalizeSettings({ grid: 5, steps: 5 }); // written, map shown: ×1

describe('directions score', () => {
  it('pays 20 per step for each right route', () => {
    const r = computeScore(easy, { correct: 6, spoken: false });
    expect(r.total).toBe(6 * 5 * 20);
    expect(r.multiplier).toBeUndefined();
    expect(computeScore(normalizeSettings({ grid: 5, steps: 10 }), { correct: 1, spoken: false }).total).toBe(200);
    expect(computeScore(easy, { correct: 0, spoken: false }).total).toBe(0);
  });
  it('multiplies for map size, hidden map and spoken directions', () => {
    expect(difficultyMultiplier(normalizeSettings({ grid: 6 }))).toBe(1.1);
    expect(difficultyMultiplier(normalizeSettings({ grid: 7, showMap: false }))).toBe(1.56);
    expect(difficultyMultiplier(normalizeSettings({ grid: 7, showMap: false, voice: 'spoken' }))).toBe(1.716);
    expect(computeScore(normalizeSettings({ grid: 7, steps: 5, showMap: false }), { correct: 2, spoken: false }).total).toBe(312);
  });
  it('drops the spoken bonus when the browser could not speak', () => {
    const s = normalizeSettings({ grid: 5, steps: 5, voice: 'spoken' });
    expect(score(s, { result: 'won', durationMs: 1, stats: { correct: 1, spoken: 'yes' } }).total).toBe(110);
    expect(score(s, { result: 'won', durationMs: 1, stats: { correct: 1, spoken: 'no' } }).total).toBe(100);
  });
  it('explains the rules for the round', () => {
    const text = scoringRules(normalizeSettings({ routes: 12, steps: 8, grid: 7, showMap: false })).join(' ');
    expect(text).toContain('160 per route');
    expect(text).toContain('up to 1920');
    expect(text).toContain('×1.56');
  });
});

describe('normalizeSettings', () => {
  it('fills defaults and clamps bad values', () => {
    expect(normalizeSettings(null)).toEqual({ routes: 8, steps: 5, grid: 6, voice: 'written', showMap: true });
    expect(normalizeSettings({ routes: 7, steps: 99, grid: 9, voice: 'sung', showMap: 'no' })).toEqual({
      routes: 8,
      steps: 10,
      grid: 6,
      voice: 'written',
      showMap: true,
    });
    expect(normalizeSettings({ routes: '12', steps: '1', grid: '7', voice: 'spoken', showMap: false })).toEqual({
      routes: 12,
      steps: 3,
      grid: 7,
      voice: 'spoken',
      showMap: false,
    });
  });
});
