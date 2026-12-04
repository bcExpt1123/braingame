import { describe, expect, it } from 'vitest';
import { answer, createGame, currentStreak, currentTrial, isConflict, isMatch, MAX_RUN, nextTrial, paletteFor, summarize, type Answer, type Trial } from './engine';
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

function run(count: number, colors: number, conflictPct: number, seed: number): Trial[] {
  const rng = seeded(seed);
  const palette = paletteFor(colors);
  const out: Trial[] = [];
  for (let i = 0; i < count; i++) out.push(nextTrial(out, palette, conflictPct, rng));
  return out;
}

describe('nextTrial', () => {
  it('uses only palette colors and makes about half the cards matches, never more than 4 alike in a row', () => {
    for (const colors of [3, 4, 6]) {
      const palette = paletteFor(colors);
      const t = run(10000, colors, 50, colors);
      for (const x of t) {
        expect(palette).toContain(x.left);
        expect(palette).toContain(x.word);
        expect(palette).toContain(x.ink);
      }
      const share = t.filter(isMatch).length / t.length;
      expect(Math.abs(share - 0.5)).toBeLessThan(0.02);
      let len = 0;
      let longest = 0;
      t.forEach((x, i) => {
        len = i > 0 && isMatch(x) === isMatch(t[i - 1]) ? len + 1 : 1;
        longest = Math.max(longest, len);
      });
      expect(longest).toBeLessThanOrEqual(MAX_RUN);
    }
  });
  it('makes the chosen share of conflict cards, including "no" cards whose word is the left word', () => {
    for (const pct of [25, 50, 75]) {
      const t = run(20000, 4, pct, pct);
      expect(Math.abs((t.filter(isConflict).length / t.length) * 100 - pct)).toBeLessThan(1.5);
      const traps = t.filter((x) => !isMatch(x) && x.word === x.left);
      expect(traps.length / t.length).toBeGreaterThan((pct / 100) * 0.2);
    }
  });
  it('works with 3 colors even on a "no" conflict card', () => {
    for (const x of run(3000, 3, 75, 1)) {
      if (!isMatch(x)) expect(x.ink).not.toBe(x.left);
      if (isConflict(x)) expect(x.word).not.toBe(x.ink);
    }
  });
});

describe('answer', () => {
  it('compares the left word with the right ink, not the right word, and draws the next card', () => {
    let s = createGame(normalizeSettings({}), seeded(3));
    for (let i = 0; i < 30; i++) {
      const t = currentTrial(s);
      const r = answer(s, t.left === t.ink, 500, seeded(i));
      expect(r.answer.correct).toBe(true);
      expect(r.answer.conflict).toBe(t.word !== t.ink);
      s = r.state;
      expect(s.trials).toHaveLength(i + 2);
    }
    const t = currentTrial(s);
    const wrong = answer(s, t.left !== t.ink, 333.6);
    expect(wrong.answer).toMatchObject({ correct: false, rtMs: 334, multiplier: 0, points: 0 });
    expect(currentStreak(wrong.state.answers)).toBe(0);
  });
  it('builds the streak multiplier every 5 right answers', () => {
    let s = createGame(normalizeSettings({}), seeded(8));
    const points: number[] = [];
    for (let i = 0; i < 11; i++) {
      const t = currentTrial(s);
      const r = answer(s, t.left === t.ink, 400);
      points.push(r.answer.points);
      s = r.state;
    }
    expect(points).toEqual([10, 10, 10, 10, 10, 20, 20, 20, 20, 20, 30]);
  });
});

describe('summarize', () => {
  const a = (correct: boolean, rtMs: number, conflict: boolean, multiplier = 1): Answer => ({
    match: true, conflict, said: correct, correct, rtMs, multiplier: correct ? multiplier : 0, points: correct ? multiplier * 10 : 0,
  });
  it('counts answers, streaks, points and the extra time conflict cards take', () => {
    expect(summarize([a(true, 400, false), a(true, 600, true), a(false, 300, true), a(true, 500, false), a(true, 800, true, 2)], 60)).toEqual({
      answered: 5,
      correct: 4,
      wrong: 1,
      accuracy: 80,
      perMinute: 4,
      medianRtMs: 550,
      conflictCostMs: 250,
      conflictAccuracy: 67,
      bestStreak: 2,
      topMultiplier: 2,
      points: 50,
    });
    expect(summarize([a(true, 400, false)], 60)).toMatchObject({ conflictCostMs: null, conflictAccuracy: null });
    expect(summarize([], 60)).toMatchObject({ correct: 0, accuracy: 0, medianRtMs: 0 });
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ durationSec: 10, colors: 7, conflictPct: 90 })).toEqual({ durationSec: 60, colors: 4, conflictPct: 50 });
    expect(normalizeSettings({ durationSec: '45', colors: '6', conflictPct: '75' })).toEqual({ durationSec: 45, colors: 6, conflictPct: 75 });
    expect(normalizeSettings({ colors: 3.5 }).colors).toBe(4);
    expect(describeSettings(normalizeSettings(null))).toBe('60 s · 4 colors · 50% conflict');
  });
});
