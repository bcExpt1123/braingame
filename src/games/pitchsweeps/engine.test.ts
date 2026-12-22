import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answer, answerPoints, createGame, dirs, gapMs, isDone, MAX_MS, MIN_MS, nextSweep, PATTERNS, playMs, redeal, summarize } from './engine';
import { describeSettings, normalizeSettings } from './settings';

describe('settings', () => {
  it('normalizes bad input to defaults', () => {
    expect(normalizeSettings({ startMs: 1, band: 'x', trials: 2 })).toEqual({ startMs: 150, band: 'middle', trials: 30 });
    expect(normalizeSettings({ startMs: 80, band: 'high', trials: 40 })).toEqual({ startMs: 80, band: 'high', trials: 40 });
    expect(describeSettings(normalizeSettings({}))).toBe('start 150 ms · middle pitch · 30 trials');
  });
});

describe('engine', () => {
  it('splits patterns and times the pair', () => {
    expect(PATTERNS.map(dirs)).toEqual([['up', 'up'], ['up', 'down'], ['down', 'up'], ['down', 'down']]);
    expect(gapMs(150)).toBe(150);
    expect(gapMs(20)).toBe(40);
    expect(playMs(100)).toBe(300);
  });
  it('follows the staircase within limits and pays more for shorter sweeps', () => {
    expect(nextSweep(150, true)).toBe(128);
    expect(nextSweep(150, false)).toBe(188);
    expect(nextSweep(22, true)).toBe(MIN_MS);
    expect(nextSweep(450, false)).toBe(MAX_MS);
    expect(answerPoints(150)).toBe(30);
    expect(answerPoints(75)).toBe(50);
    expect(answerPoints(10)).toBe(160);
  });
  it('uses every pattern', () => {
    const seen = new Set(Array.from({ length: 40 }, (_, i) => createGame(normalizeSettings({}), seededRng(i)).trial.pattern));
    expect(seen.size).toBe(4);
  });
  it('scores answers and ends after the trials', () => {
    const rng = seededRng(5);
    let s = createGame(normalizeSettings({ trials: 20, startMs: 150 }), rng);
    const r1 = answer(s, s.trial.pattern, 800.4, rng);
    expect(r1.record).toMatchObject({ correct: true, sweepMs: 150, points: 30, rtMs: 800 });
    expect(r1.state.trial.sweepMs).toBe(128);
    const wrong = PATTERNS.find((p) => p !== r1.state.trial.pattern)!;
    const r2 = answer(r1.state, wrong, 500, rng);
    expect(r2.record).toMatchObject({ correct: false, points: 0 });
    expect(r2.state.sweepMs).toBe(160);
    const r3 = answer(r2.state, null, 6000, rng);
    expect(r3.record.given).toBeNull();
    s = r3.state;
    while (!isDone(s)) s = answer(s, s.trial.pattern, 700, rng).state;
    const sum = summarize(s);
    expect(sum).toMatchObject({ correct: 18, wrong: 1, timeouts: 1, accuracy: 90, finalMs: s.sweepMs });
    expect(sum.bestMs).toBe(Math.min(...s.records.filter((r) => r.correct).map((r) => r.sweepMs)));
    expect(sum.points).toBe(s.records.reduce((a, r) => a + r.points, 0));
  });

  it('deals a new pattern at the same length after a pause', () => {
    const s0 = createGame(normalizeSettings({}), seededRng(1));
    const seen = new Set<string>();
    for (let seed = 1; seed <= 20; seed++) {
      const s1 = redeal(s0, seededRng(seed));
      expect(s1.trial.sweepMs).toBe(s0.trial.sweepMs);
      expect(s1.records).toEqual(s0.records);
      seen.add(s1.trial.pattern);
    }
    expect(seen.size).toBeGreaterThan(1);
  });
});
