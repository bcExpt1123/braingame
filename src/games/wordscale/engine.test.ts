import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { accuracy, check, createGame, currentPuzzle, isDone, makePuzzle, PERFECT_BONUS, place, pointsFor, POINTS_PER_WORD, summarize, unplace, type WordScaleState } from './engine';
import { SCALES } from './scales';
import { describeSettings, normalizeSettings } from './settings';

/** Places the current puzzle's words in the right order. */
function solve(s: WordScaleState, rtMs = 4000) {
  const p = currentPuzzle(s)!;
  let r: ReturnType<typeof place> = { state: s };
  for (const w of p.order) r = place(r.state, p.pool.indexOf(w), rtMs);
  return r;
}

describe('scales', () => {
  it('has at least 30 scales of five different words, each with a topic and two ends', () => {
    expect(SCALES.length).toBeGreaterThanOrEqual(30);
    for (const s of SCALES) {
      expect(new Set(s.words).size).toBe(5);
      expect(s.topic && s.low && s.high).toBeTruthy();
      for (const w of s.words) expect(w).toMatch(/^[a-z][a-z -]*[a-z]$/);
    }
  });
});

describe('settings', () => {
  it('fills defaults and rejects unknown values', () => {
    expect(normalizeSettings(undefined)).toEqual({ words: 4, puzzles: 12, limitSec: 30 });
    expect(normalizeSettings({ words: 6, puzzles: 5, limitSec: 10 })).toEqual(normalizeSettings({}));
    expect(normalizeSettings({ words: '5', puzzles: 16, limitSec: 0 })).toEqual({ words: 5, puzzles: 16, limitSec: 0 });
    expect(describeSettings(normalizeSettings({ limitSec: 0 }))).toBe('4 words · 12 puzzles · no limit');
  });
});

describe('puzzles', () => {
  it('keeps the scale order for the chosen words and never offers them already in order', () => {
    const rng = seededRng(1);
    for (const n of [3, 4, 5]) {
      for (const sc of SCALES) {
        const p = makePuzzle(sc, n, rng);
        expect(p.order.length).toBe(n);
        const idx = p.order.map((w) => sc.words.indexOf(w));
        expect(idx).toEqual([...idx].sort((a, b) => a - b));
        expect([...p.pool].sort()).toEqual([...p.order].sort());
        expect(p.pool).not.toEqual(p.order);
      }
    }
  });
  it('deals different scales', () => {
    const s = createGame(normalizeSettings({ puzzles: 16 }), seededRng(2));
    expect(new Set(s.puzzles.map((p) => p.scale.topic + p.scale.words[0])).size).toBe(16);
  });
});

describe('placing', () => {
  it('fills slots in turn, ignores repeats, takes words back, and checks when full', () => {
    let s = createGame(normalizeSettings({ words: 4, puzzles: 8 }), seededRng(3));
    const p = currentPuzzle(s)!;
    s = place(s, 0, 100).state;
    expect(place(s, 0, 100).state).toBe(s);
    expect(place(s, 9, 100).state).toBe(s);
    s = place(s, 1, 100).state;
    s = unplace(s, 0);
    expect(s.placed).toEqual([1]);
    expect(unplace(s, 5)).toBe(s);
    s = unplace(s, 0);
    const r = solve(s, 3456);
    expect(r.record).toMatchObject({ perfect: true, rightPlaces: 4, points: 4 * POINTS_PER_WORD + PERFECT_BONUS, rtMs: 3456, order: p.order });
    expect(r.state.placed).toEqual([]);
    expect(r.state.records.length).toBe(1);
  });
  it('gives partial credit per word in its place and checks a half-done puzzle on timeout', () => {
    let s = createGame(normalizeSettings({ words: 3, puzzles: 8 }), seededRng(4));
    const p = currentPuzzle(s)!;
    // Swap the first two: only the last word is in its place.
    for (const w of [p.order[1], p.order[0], p.order[2]]) s = place(s, p.pool.indexOf(w), 2000).state;
    expect(s.records[0]).toMatchObject({ rightPlaces: 1, perfect: false, points: 10 });
    const q = currentPuzzle(s)!;
    s = place(s, q.pool.indexOf(q.order[0]), 100).state;
    const t = check(s, 30000, true)!;
    expect(t.record).toMatchObject({ rightPlaces: 1, timedOut: true, given: [q.order[0], null, null], points: 10 });
    expect(pointsFor(3, 3)).toBe(60);
    expect(pointsFor(0, 5)).toBe(0);
  });
  it('sums up a game', () => {
    let s = createGame(normalizeSettings({ words: 4, puzzles: 8 }), seededRng(5));
    s = check(s, 30000, true)!.state;
    while (!isDone(s)) s = solve(s).state;
    const sum = summarize(s);
    expect(sum).toEqual({ puzzles: 8, perfect: 7, rightPlaces: 28, totalPlaces: 32, points: 7 * 70, timeouts: 1, medianRtMs: 4000 });
    expect(accuracy(sum)).toBe(88);
  });
});
