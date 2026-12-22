import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { SYMBOLS } from '../samelast/symbols';
import { answer, createGame, currentPair, currentStreak, placeName, SHAPE_COUNT, summarize, type Item, type SamePlaceState } from './engine';
import { DEFAULT_SETTINGS, normalizeSettings } from './settings';

/** Plays `n` right answers and returns the state. */
function playRight(state: SamePlaceState, n: number, rng: () => number): SamePlaceState {
  for (let i = 0; i < n; i++) {
    const p = currentPair(state);
    state = answer(state, p.prev.place === p.current.place, 400, rng).state;
  }
  return state;
}
const fixed = (items: Item[], distractors = true): SamePlaceState => ({ items, answers: [], settings: { ...DEFAULT_SETTINGS, distractors } });

describe('same place engine', () => {
  it('has a drawing for every shape', () => {
    expect(SYMBOLS).toHaveLength(SHAPE_COUNT);
  });
  it('repeats the spot about half the time, never more than 4 of a kind in a row, inside the grid', () => {
    for (const grid of [2, 3, 4]) {
      const rng = seededRng(grid);
      const { items } = playRight(createGame(normalizeSettings({ grid }), rng), 4000, rng);
      const same = items.slice(1).map((it, i) => it.place === items[i].place);
      const share = same.filter(Boolean).length / same.length;
      expect(share).toBeGreaterThan(0.46);
      expect(share).toBeLessThan(0.54);
      let run = 1;
      for (let i = 1; i < same.length; i++) {
        run = same[i] === same[i - 1] ? run + 1 : 1;
        expect(run).toBeLessThanOrEqual(4);
      }
      expect(new Set(items.map((i) => i.place)).size).toBe(grid * grid);
      expect(Math.max(...items.map((i) => i.place))).toBe(grid * grid - 1);
    }
  });
  it('changes the shape independently of the spot', () => {
    const rng = seededRng(11);
    const { items } = playRight(createGame(DEFAULT_SETTINGS, rng), 6000, rng);
    const share = (samePlace: boolean) => {
      const idx = items.slice(1).map((it, i) => ({ it, prev: items[i] })).filter((p) => (p.it.place === p.prev.place) === samePlace);
      return idx.filter((p) => p.it.shape === p.prev.shape).length / idx.length;
    };
    expect(share(true)).toBeCloseTo(0.5, 1);
    expect(share(false)).toBeCloseTo(0.5, 1);
    expect(new Set(items.map((i) => i.shape)).size).toBe(SHAPE_COUNT);
  });
  it('uses one shape when distractors are off', () => {
    const rng = seededRng(3);
    const s = playRight(createGame(normalizeSettings({ distractors: false }), rng), 200, rng);
    expect(new Set(s.items.map((i) => i.shape))).toEqual(new Set([0]));
    expect(s.answers.some((a) => a.conflict)).toBe(false);
  });
  it('judges the spot, not the shape', () => {
    const samePlace = answer(fixed([{ place: 4, shape: 1 }, { place: 4, shape: 2 }]), true, 300.4);
    expect(samePlace.answer).toMatchObject({ same: true, correct: true, conflict: true, rtMs: 300, points: 10 });
    const sameShape = answer(fixed([{ place: 4, shape: 1 }, { place: 0, shape: 1 }]), true, 300);
    expect(sameShape.answer).toMatchObject({ same: false, correct: false, conflict: true, points: 0 });
    const agree = answer(fixed([{ place: 4, shape: 1 }, { place: 4, shape: 1 }]), true, 300);
    expect(agree.answer).toMatchObject({ correct: true, conflict: false });
  });
  it('raises the multiplier with the streak and resets it on a wrong answer', () => {
    const rng = seededRng(8);
    let s = playRight(createGame(DEFAULT_SETTINGS, rng), 6, rng);
    expect(s.answers.map((a) => a.multiplier)).toEqual([1, 1, 1, 1, 1, 2]);
    const p = currentPair(s);
    s = answer(s, p.prev.place !== p.current.place, 400, rng).state;
    expect(currentStreak(s.answers)).toBe(0);
    expect(summarize(s.answers, 60)).toMatchObject({ answered: 7, correct: 6, wrong: 1, accuracy: 86, bestStreak: 6, topMultiplier: 2, points: 70, perMinute: 6, medianRtMs: 400 });
  });
  it('splits answer times by whether the shape misled', () => {
    const base = { same: true, said: true, correct: true, multiplier: 1, points: 10 };
    const s = summarize([{ ...base, conflict: true, rtMs: 700 }, { ...base, conflict: false, rtMs: 500 }, { ...base, correct: false, conflict: true, rtMs: 100 }], 60);
    expect(s).toMatchObject({ conflictMs: 700, agreeMs: 500 });
    expect(summarize([], 60)).toMatchObject({ accuracy: 0, conflictMs: 0, medianRtMs: 0 });
  });
  it('names squares by row and column', () => {
    expect(placeName(0, 3)).toBe('row 1, column 1');
    expect(placeName(5, 3)).toBe('row 2, column 3');
  });
  it('normalizes unknown settings', () => {
    expect(normalizeSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ durationSec: 5, grid: 7, distractors: 'yes' })).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ durationSec: '90', grid: 4, distractors: false })).toEqual({ durationSec: 90, grid: 4, distractors: false });
  });
});
