import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answerRound, countsAfter, createRound, describeMoves, ITEMS, MAX_COUNT, summarize, type Answer } from './engine';
import { describeSettings, EVENT_COUNTS, normalizeSettings, TYPE_COUNTS } from './settings';

describe('createRound', () => {
  it('uses the set number of item types and moves, and never goes below 0 or above the cap', () => {
    for (const types of TYPE_COUNTS)
      for (const events of EVENT_COUNTS)
        for (let seed = 0; seed < 40; seed++) {
          const r = createRound({ types, events }, seededRng(seed * 31 + types * 7 + events));
          expect(new Set(r.items).size).toBe(types);
          expect(r.items.every((it) => ITEMS.includes(it))).toBe(true);
          expect(r.moves).toHaveLength(events);
          expect(r.moves.every((m) => r.items.includes(m.item))).toBe(true);
          for (let n = 0; n <= events; n++) {
            const c = countsAfter(r.moves, n);
            expect(Object.values(c).every((v) => v >= 0 && v <= MAX_COUNT)).toBe(true);
          }
          expect(r.counts).toEqual(countsAfter(r.moves));
          expect(r.moves.some((m) => m.item === r.asked)).toBe(true);
        }
  });
  it('takes items out as well as putting them in', () => {
    const rng = seededRng(5);
    let outs = 0;
    let total = 0;
    for (let i = 0; i < 200; i++) {
      const r = createRound({ types: 3, events: 14 }, rng);
      outs += r.moves.filter((m) => m.delta < 0).length;
      total += r.moves.length;
    }
    expect(outs / total).toBeGreaterThan(0.25);
    expect(outs / total).toBeLessThan(0.45);
  });
  it('starts from an empty box: the first move puts something in', () => {
    for (let seed = 0; seed < 50; seed++) expect(createRound({ types: 2, events: 6 }, seededRng(seed)).moves[0].delta).toBe(1);
  });
});

describe('answers', () => {
  const r = createRound({ types: 3, events: 10 }, seededRng(9));
  it('checks the count of the asked item', () => {
    const actual = r.counts[r.asked];
    expect(answerRound(r, 1, actual, 812.4)).toMatchObject({ correct: true, actual, rtMs: 812, item: r.asked });
    expect(answerRound(r, 1, actual + 1, 500).correct).toBe(false);
  });
  it('writes moves for the log', () => {
    expect(describeMoves([{ item: 'egg', delta: 1 }, { item: 'egg', delta: -1 }])).toBe('+egg −egg');
  });
  it('summarizes', () => {
    const a = (correct: boolean, said: number, actual: number, rtMs: number): Answer => ({ round: 1, item: 'egg', said, actual, correct, rtMs });
    expect(summarize([a(true, 2, 2, 900), a(false, 3, 2, 400), a(true, 1, 1, 1500), a(false, 5, 2, 100)])).toEqual({
      rounds: 4, correct: 2, accuracy: 50, medianMs: 1200, offByOne: 1,
    });
    expect(summarize([])).toEqual({ rounds: 0, correct: 0, accuracy: 0, medianMs: 0, offByOne: 0 });
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ types: 9, events: '14', speed: 'warp', rounds: 15 })).toEqual({ types: 3, events: 14, speed: 'normal', rounds: 15 });
    expect(describeSettings(normalizeSettings(null))).toBe('3 items · 10 moves · normal · 10 rounds');
  });
});
