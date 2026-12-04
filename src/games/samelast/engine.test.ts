import { describe, expect, it } from 'vitest';
import { answer, createGame, drawChance, currentPair, currentStreak, MAX_RUN, multiplierFor, nextSymbol, summarize, type Answer } from './engine';
import { describeSettings, normalizeSettings } from './settings';

/** Deterministic RNG (mulberry32) so runs are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Builds a long run of symbols the way the game does. */
function run(count: number, symbols: number, matchPct: number, seed: number): number[] {
  const rng = seeded(seed);
  const out: number[] = [];
  for (let i = 0; i < count; i++) out.push(nextSymbol(out, symbols, matchPct, rng));
  return out;
}

describe('nextSymbol', () => {
  it('stays inside the symbol set and changes to a different symbol when not repeating', () => {
    for (const symbols of [3, 4, 6]) {
      const s = run(2000, symbols, 50, symbols);
      expect(Math.min(...s)).toBe(0);
      expect(Math.max(...s)).toBe(symbols - 1);
    }
  });
  it('repeats about as often as chosen, never more than 4 of one kind in a row', () => {
    for (const pct of [33, 50, 67]) {
      const s = run(20000, 4, pct, pct);
      const kinds = s.slice(1).map((x, i) => x === s[i]);
      const share = (kinds.filter(Boolean).length / kinds.length) * 100;
      expect(Math.abs(share - pct)).toBeLessThan(1.5);
      let longest = 0;
      let len = 0;
      kinds.forEach((k, i) => {
        len = i > 0 && k === kinds[i - 1] ? len + 1 : 1;
        longest = Math.max(longest, len);
      });
      expect(longest).toBeLessThanOrEqual(MAX_RUN);
    }
  });
});

describe('drawChance', () => {
  it('is even at 50% and leans further than the target to make up for the run cap', () => {
    expect(drawChance(50)).toBeCloseTo(0.5, 6);
    expect(drawChance(67)).toBeGreaterThan(0.67);
    expect(drawChance(33)).toBeLessThan(0.33);
    expect(drawChance(33) + drawChance(67)).toBeCloseTo(1, 6);
  });
});

describe('answer', () => {
  it('scores "same" against the symbol just before and draws the next one', () => {
    let s = createGame(normalizeSettings({}), seeded(4));
    expect(s.symbols).toHaveLength(2);
    for (let i = 0; i < 30; i++) {
      const { prev, current } = currentPair(s);
      const r = answer(s, prev === current, 400, seeded(i));
      expect(r.answer.correct).toBe(true);
      expect(r.answer.same).toBe(prev === current);
      s = r.state;
      expect(s.symbols).toHaveLength(i + 3);
    }
    const { prev, current } = currentPair(s);
    const wrong = answer(s, prev !== current, 250.4);
    expect(wrong.answer).toMatchObject({ correct: false, rtMs: 250, multiplier: 0, points: 0 });
    expect(currentStreak(wrong.state.answers)).toBe(0);
  });
  it('raises the multiplier every 5 right answers in a row, up to ×5', () => {
    expect([0, 4, 5, 9, 10, 19, 20, 99].map(multiplierFor)).toEqual([1, 1, 2, 2, 3, 4, 5, 5]);
    let s = createGame(normalizeSettings({}), seeded(9));
    const points: number[] = [];
    for (let i = 0; i < 12; i++) {
      const { prev, current } = currentPair(s);
      const r = answer(s, prev === current, 300);
      points.push(r.answer.points);
      s = r.state;
    }
    expect(points).toEqual([10, 10, 10, 10, 10, 20, 20, 20, 20, 20, 30, 30]);
  });
});

describe('summarize', () => {
  const a = (correct: boolean, rtMs: number, multiplier = 1): Answer => ({ same: true, said: correct, correct, rtMs, multiplier: correct ? multiplier : 0, points: correct ? multiplier * 10 : 0 });
  it('counts right and wrong answers, speed, streaks and points', () => {
    expect(summarize([a(true, 400), a(true, 500), a(false, 300), a(true, 600), a(true, 700, 2)], 60)).toEqual({
      answered: 5,
      correct: 4,
      wrong: 1,
      accuracy: 80,
      perMinute: 4,
      medianRtMs: 550,
      bestStreak: 2,
      topMultiplier: 2,
      points: 50,
    });
    expect(summarize([a(true, 400)], 45).perMinute).toBe(1.3);
    expect(summarize([], 60)).toMatchObject({ correct: 0, accuracy: 0, medianRtMs: 0, topMultiplier: 0 });
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ durationSec: 10, symbols: 5, matchPct: 90 })).toEqual({ durationSec: 60, symbols: 4, matchPct: 50 });
    expect(normalizeSettings({ durationSec: '90', symbols: '6', matchPct: '33' })).toEqual({ durationSec: 90, symbols: 6, matchPct: 33 });
    expect(describeSettings(normalizeSettings(null))).toBe('60 s · 4 symbols · 50% same');
  });
});
