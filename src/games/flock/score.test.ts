import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const base = normalizeSettings({}); // 50% mixed, still, 2 directions → ×1

describe('flock score', () => {
  it('gives 30 per right answer plus a speed bonus against a 650 ms median', () => {
    // 20 × 30 = 600; median 520 → +20% = +120.
    const r = computeScore(base, { correct: 20, wrong: 0, misses: 0, medianRtMs: 520, won: true });
    expect(r.total).toBe(720);
    expect(r.multiplier).toBeUndefined();
  });
  it('caps the slow penalty at −50% and takes off wrong and missed answers', () => {
    const r = computeScore(base, { correct: 10, wrong: 2, misses: 1, medianRtMs: 2000, won: true });
    expect(r.total).toBe(300 - 150 - 60 - 15);
  });
  it('gives no speed part for a stopped round or without right answers, and never goes below zero', () => {
    expect(computeScore(base, { correct: 10, wrong: 0, misses: 0, medianRtMs: 100, won: false }).total).toBe(300);
    expect(computeScore(base, { correct: 0, wrong: 5, misses: 0, medianRtMs: 0, won: true }).total).toBe(0);
  });
  it('multiplies for mixed share, motion and directions', () => {
    expect(difficultyMultiplier(normalizeSettings({ incongruentPct: 30 }))).toBe(0.9);
    expect(difficultyMultiplier(normalizeSettings({ incongruentPct: 70, motion: 'moving', directions: 4 }))).toBe(1.59);
    expect(difficultyMultiplier(normalizeSettings({ motion: 'moving' }))).toBe(1.2);
  });
  it('reads finish stats, where a missing median is a dash', () => {
    expect(score(base, { result: 'won', durationMs: 1, stats: { correct: 0, wrong: 1, misses: 3, medianRtMs: '—' } }).total).toBe(0);
    expect(score(base, { result: 'won', durationMs: 1, stats: { correct: 4, wrong: 0, misses: 0, medianRtMs: 650 } }).total).toBe(120);
  });
  it('states this round’s multiplier in the rules', () => {
    expect(scoringRules(normalizeSettings({ motion: 'moving' })).join(' ')).toContain('this round: ×1.2');
  });
});
