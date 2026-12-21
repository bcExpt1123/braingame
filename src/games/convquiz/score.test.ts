import { describe, expect, it } from 'vitest';
import { computeScore, score } from './score';
import { normalizeSettings } from './settings';

describe('conversation quiz score', () => {
  it('adds the level points of the right answers', () => {
    const b = computeScore(normalizeSettings({ show: 'text' }), { correct: 12, points: 600 });
    expect(b.total).toBe(600);
    expect(b.multiplier).toBeUndefined();
  });

  it('gives ×1.25 for audio only, ×1 with a transcript', () => {
    expect(computeScore(normalizeSettings({ show: 'audio' }), { correct: 9, points: 720 }).total).toBe(900);
    expect(computeScore(normalizeSettings({ show: 'both' }), { correct: 9, points: 720 }).total).toBe(720);
  });

  it('scores by the mode really played', () => {
    const audio = normalizeSettings({ show: 'audio' });
    expect(score(audio, { result: 'won', durationMs: 1, stats: { correct: 5, points: 200, mode: 'text' } }).total).toBe(200);
    expect(score(audio, { result: 'won', durationMs: 1, stats: { correct: 5, points: 200, mode: 'audio' } }).total).toBe(250);
    expect(score(audio, { result: 'won', durationMs: 1, stats: {} }).total).toBe(0);
  });
});
