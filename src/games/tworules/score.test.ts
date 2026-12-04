import { describe, expect, it } from 'vitest';
import { computeScore, roundMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const cards = normalizeSettings({}); // 48 cards, 50% → ×1
const timed = normalizeSettings({ length: '90s' });

describe('two rules score', () => {
  it('gives 30 per right answer, a streak bonus and a speed bonus on card rounds', () => {
    // 40 × 30 = 1200; 4 streak bonuses = 80; median 800 → +20% = +240; 3 wrong −90; 2 misses −30.
    const r = computeScore(cards, { correct: 40, wrong: 3, misses: 2, streakBonuses: 4, medianRtMs: 800, won: true });
    expect(r.parts.map((p) => p.points)).toEqual([1200, 80, 240, -90, -30]);
    expect(r.total).toBe(1400);
  });
  it('caps the slow penalty and gives no speed part on a stopped round', () => {
    expect(computeScore(cards, { correct: 10, wrong: 0, misses: 0, streakBonuses: 0, medianRtMs: 5000, won: true }).total).toBe(150);
    expect(computeScore(cards, { correct: 10, wrong: 0, misses: 0, streakBonuses: 0, medianRtMs: 100, won: false }).total).toBe(300);
  });
  it('scales timed rounds to a minute with no speed part', () => {
    const r = computeScore(timed, { correct: 60, wrong: 0, misses: 0, streakBonuses: 12, medianRtMs: 400, won: true });
    expect(r.parts.map((p) => p.label)).toEqual(['Right answers', 'Streak bonus']);
    expect(r.total).toBe(Math.round((1800 + 240) * 0.67));
  });
  it('multiplies by switch rate', () => {
    expect(roundMultiplier(normalizeSettings({ switchPct: 75 }))).toBe(1.15);
    expect(roundMultiplier(normalizeSettings({ switchPct: 25, length: '60s' }))).toBe(0.9);
    expect(roundMultiplier(normalizeSettings({ switchPct: 75, length: '90s' }))).toBe(0.77);
  });
  it('reads finish stats and never goes below zero', () => {
    expect(score(cards, { result: 'won', durationMs: 1, stats: { correct: 0, wrong: 2, misses: 0, streakBonuses: 0, medianRtMs: '—' } }).total).toBe(0);
    expect(score(cards, { result: 'won', durationMs: 1, stats: { correct: 2, wrong: 0, misses: 0, streakBonuses: 0, medianRtMs: 1000 } }).total).toBe(60);
  });
  it('explains the rules for this round', () => {
    expect(scoringRules(timed).join(' ')).toContain('Timed round');
    expect(scoringRules(cards).join(' ')).toContain('par is a median of 1000 ms');
  });
});
