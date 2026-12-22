import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answer, answerPoints, createGame, dirs, gapMs, isDone, MAX_MS, MIN_MS, nextDuration, PATTERNS, redeal, ringBands, ringOffset, summarize } from './engine';
import { describeSettings, normalizeSettings } from './settings';

describe('settings', () => {
  it('normalizes bad input to defaults', () => {
    expect(normalizeSettings({ startMs: 9, contrast: 'x', trials: 1 })).toEqual({ startMs: 250, contrast: 'high', trials: 30 });
    expect(normalizeSettings({ startMs: 150, contrast: 'low', trials: 40 })).toEqual({ startMs: 150, contrast: 'low', trials: 40 });
    expect(describeSettings(normalizeSettings({}))).toBe('start 250 ms · high contrast · 30 trials');
  });
});

describe('rings', () => {
  it('lists band edges from the outside in, alternating colors', () => {
    const bands = ringBands(100, 28, 0);
    expect(bands[0].r).toBe(100);
    for (let i = 1; i < bands.length; i++) {
      expect(bands[i].r).toBeLessThan(bands[i - 1].r);
      expect(bands[i].r).toBeGreaterThan(0);
    }
    for (let i = 2; i < bands.length; i++) expect(bands[i].color).not.toBe(bands[i - 1].color);
    expect(bands.length).toBeGreaterThanOrEqual(7);
  });
  it('moves the rings outward or inward over time', () => {
    expect(ringOffset('out', 1000, 10)).toBeGreaterThan(0);
    expect(ringOffset('in', 1000, 10)).toBeLessThan(0);
    // A ring edge just inside r moves past r when the rings move outward.
    const at = (o: number) => ringBands(100, 28, o).find((b) => b.r < 100)!.r;
    expect(at(ringOffset('out', 20, 28))).toBeGreaterThan(at(0) - 14);
    expect(ringBands(100, 28, 28).map((b) => b.r)).toEqual(ringBands(100, 28, 0).map((b) => b.r));
  });
});

describe('engine', () => {
  it('times and splits patterns', () => {
    expect(PATTERNS.map(dirs)).toEqual([['out', 'out'], ['out', 'in'], ['in', 'out'], ['in', 'in']]);
    expect(gapMs(250)).toBe(250);
    expect(gapMs(30)).toBe(60);
  });
  it('follows the staircase within limits and pays more for shorter patterns', () => {
    expect(nextDuration(250, true)).toBe(213);
    expect(nextDuration(250, false)).toBe(313);
    expect(nextDuration(33, true)).toBe(MIN_MS);
    expect(nextDuration(700, false)).toBe(MAX_MS);
    expect(answerPoints(250)).toBe(26);
    expect(answerPoints(100)).toBe(50);
    expect(answerPoints(5)).toBe(143);
  });
  it('scores answers and ends after the trials', () => {
    const rng = seededRng(9);
    let s = createGame(normalizeSettings({ trials: 20 }), rng);
    const r1 = answer(s, s.trial.pattern, 700, rng);
    expect(r1.record).toMatchObject({ correct: true, durationMs: 250, points: 26 });
    const wrong = PATTERNS.find((p) => p !== r1.state.trial.pattern)!;
    const r2 = answer(r1.state, wrong, 600, rng);
    expect(r2.record.correct).toBe(false);
    s = answer(r2.state, null, 6000, rng).state;
    while (!isDone(s)) s = answer(s, s.trial.pattern, 650, rng).state;
    const sum = summarize(s);
    expect(sum).toMatchObject({ correct: 18, wrong: 1, timeouts: 1, accuracy: 90, finalMs: s.durationMs, medianRtMs: 650 });
    expect(sum.bestMs).toBe(Math.min(...s.records.filter((r) => r.correct).map((r) => r.durationMs)));
  });

  it('deals a new pattern at the same duration after a pause', () => {
    const s0 = createGame(normalizeSettings({}), seededRng(1));
    const seen = new Set<string>();
    for (let seed = 1; seed <= 20; seed++) {
      const s1 = redeal(s0, seededRng(seed));
      expect(s1.trial.durationMs).toBe(s0.trial.durationMs);
      expect(s1.records).toEqual(s0.records);
      seen.add(s1.trial.pattern);
    }
    expect(seen.size).toBeGreaterThan(1);
  });
});
