import { describe, expect, it } from 'vitest';
import { computeScore, score, TYPE_MULTIPLIER } from './score';
import { normalizeSettings } from './settings';

describe('phrase flash score', () => {
  it('adds the points of the words read', () => {
    const b = computeScore(normalizeSettings({ answer: 'pick' }), { points: 340, wordsRight: 30 });
    expect(b.total).toBe(340);
    expect(b.multiplier).toBeUndefined();
  });

  it('gives ×1.25 for typed answers', () => {
    expect(TYPE_MULTIPLIER).toBe(1.25);
    expect(computeScore(normalizeSettings({ answer: 'type' }), { points: 400, wordsRight: 30 }).total).toBe(500);
  });

  it('reads the finished game stats and survives missing ones', () => {
    const s = normalizeSettings({});
    expect(score(s, { result: 'won', durationMs: 1, stats: { points: 212, wordsRight: 20 } }).total).toBe(212);
    expect(score(s, { result: 'won', durationMs: 1, stats: {} }).total).toBe(0);
  });

  it('normalizes settings', () => {
    expect(normalizeSettings({ answer: 'x', startLength: 9, flashMs: 123, trials: 7 })).toEqual(normalizeSettings({}));
    expect(normalizeSettings({ flashMs: 100, startLength: 6, trials: 40, answer: 'type' })).toEqual({ flashMs: 100, startLength: 6, trials: 40, answer: 'type' });
  });
});
