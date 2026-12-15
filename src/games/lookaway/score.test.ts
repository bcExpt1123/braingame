import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score } from './score';
import { normalizeSettings } from './settings';

const toward = normalizeSettings({ mode: 'toward' }); // ×1

describe('look away score', () => {
  it('sums right-answer points and takes 10 per wrong answer', () => {
    const r = computeScore(toward, { correct: 18, correctPoints: 540, wrong: 2, timeouts: 0 });
    expect(r.total).toBe(520);
    expect(r.parts.map((p) => p.label)).toEqual(['Right answers', 'Wrong answers']);
  });
  it('lists timeouts at 0 and never goes below 0', () => {
    const r = computeScore(toward, { correct: 0, correctPoints: 0, wrong: 5, timeouts: 3 });
    expect(r.total).toBe(0);
    expect(r.parts.map((p) => p.label)).toEqual(['Right answers', 'Wrong answers', 'No answer']);
  });
  it('applies the mode multiplier', () => {
    expect(difficultyMultiplier(normalizeSettings({ mode: 'away' }))).toBe(1.2);
    expect(difficultyMultiplier(normalizeSettings({ mode: 'mixed' }))).toBe(1.3);
    expect(computeScore(normalizeSettings({ mode: 'mixed' }), { correct: 10, correctPoints: 300, wrong: 0, timeouts: 0 }).total).toBe(390);
    expect(computeScore(toward, { correct: 10, correctPoints: 300, wrong: 0, timeouts: 0 }).multiplier).toBeUndefined();
  });
  it('reads finish stats', () => {
    expect(score(toward, { result: 'won', durationMs: 60_000, stats: { correct: 12, correctPoints: 400, wrong: 3, timeouts: 1, medianRtMs: '—' } }).total).toBe(370);
  });
});
