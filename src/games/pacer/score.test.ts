import { describe, expect, it } from 'vitest';
import { MAX_WPM } from './engine';
import { computeScore, score } from './score';
import { normalizeSettings } from './settings';

describe('reading pacer score', () => {
  it('is words per minute × share of questions right', () => {
    expect(computeScore({ wpm: 250, right: 9, questions: 9 }).total).toBe(250);
    expect(computeScore({ wpm: 250, right: 8, questions: 9 }).total).toBe(222);
    expect(computeScore({ wpm: 300, right: 0, questions: 9 }).total).toBe(0);
  });

  it('caps the speed and survives missing numbers', () => {
    expect(computeScore({ wpm: 5000, right: 3, questions: 3 }).total).toBe(MAX_WPM);
    expect(computeScore({ wpm: 200, right: 0, questions: 0 }).total).toBe(0);
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: {} }).total).toBe(0);
  });

  it('reads the finished game stats', () => {
    expect(score(normalizeSettings({}), { result: 'won', durationMs: 1, stats: { wpm: 240, right: 6, questions: 9 } }).total).toBe(160);
  });
});
