import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answer, COINS, createGame, currentRound, fits, isDone, itemValue, limitMs, makeRound, RATIO, speedBonus, sum, summarize, TAG_MAX, TAG_MIN, valueText } from './engine';
import { CLOSENESS, describeSettings, normalizeSettings } from './settings';

describe('settings', () => {
  it('fills defaults and rejects unknown values', () => {
    expect(normalizeSettings(null)).toEqual({ kind: 'coins', groups: 3, items: 4, closeness: 'normal', rounds: 15 });
    expect(normalizeSettings({ kind: 'notes', groups: 4, items: 9, closeness: 'x', rounds: 11 })).toEqual(normalizeSettings({}));
    expect(normalizeSettings({ kind: 'tags', groups: '2', items: 6, closeness: 'hard', rounds: 20 })).toEqual({ kind: 'tags', groups: 2, items: 6, closeness: 'hard', rounds: 20 });
    expect(describeSettings(normalizeSettings({}))).toBe('coins · 3 groups of 4 · normal · 15 rounds');
  });
});

describe('items', () => {
  it('draws coins from the set and tags in tenths within range', () => {
    const rng = seededRng(1);
    for (let i = 0; i < 300; i++) {
      expect(COINS).toContain(itemValue('coins', rng));
      const t = itemValue('tags', rng);
      expect(t % 10).toBe(0);
      expect(t).toBeGreaterThanOrEqual(TAG_MIN);
      expect(t).toBeLessThanOrEqual(TAG_MAX);
    }
    expect(valueText('coins', 50)).toBe('50');
    expect(valueText('tags', 340)).toBe('3.40');
  });
});

describe('rounds', () => {
  it('checks the closeness of the two best totals', () => {
    expect(fits([100, 90, 20], 'normal')).toBe(true); // 1.11
    expect(fits([100, 100, 20], 'easy')).toBe(false); // a tie
    expect(fits([105, 100], 'hard')).toBe(true);
    expect(fits([150, 100], 'hard')).toBe(false);
  });
  it('makes groups of the set size with one clear best, at the set closeness', () => {
    const rng = seededRng(4);
    for (const c of CLOSENESS) {
      for (const kind of ['coins', 'tags'] as const) {
        for (const [groups, items] of [[2, 3], [3, 6]]) {
          for (let i = 0; i < 25; i++) {
            const r = makeRound(kind, groups, items, c.id, rng);
            expect(r.groups.length).toBe(groups);
            for (const g of r.groups) expect(g.length).toBe(items);
            expect(r.totals).toEqual(r.groups.map(sum));
            const sorted = [...r.totals].sort((a, b) => b - a);
            expect(r.totals[r.answer]).toBe(sorted[0]);
            expect(sorted[0]).toBeGreaterThan(sorted[1]);
            const [lo, hi] = RATIO[c.id];
            expect(sorted[0] / sorted[1]).toBeGreaterThanOrEqual(lo);
            expect(sorted[0] / sorted[1]).toBeLessThanOrEqual(hi);
          }
        }
      }
    }
  });
  it('puts the best group in every position', () => {
    const rng = seededRng(8);
    const seen = new Set<number>();
    for (let i = 0; i < 60; i++) seen.add(makeRound('coins', 3, 4, 'normal', rng).answer);
    expect([...seen].sort()).toEqual([0, 1, 2]);
  });
  it('alternates coins and tags when mixed', () => {
    const s = createGame(normalizeSettings({ kind: 'mixed', rounds: 10 }), seededRng(2));
    for (let i = 1; i < 10; i++) expect(s.rounds[i].kind).not.toBe(s.rounds[i - 1].kind);
  });
});

describe('game', () => {
  it('gives a time limit by the number of items', () => {
    expect(limitMs(3, 4)).toBe(11600);
    expect(limitMs(2, 3)).toBe(6800);
  });
  it('scores picks with a speed bonus, counts timeouts and ignores bad picks', () => {
    let s = createGame(normalizeSettings({ rounds: 10, groups: 3, items: 4 }), seededRng(3));
    expect(answer(s, 3, 100)).toBeNull();
    let r = answer(s, currentRound(s)!.answer, 2900)!;
    expect(r.record).toMatchObject({ correct: true, rtMs: 2900, speedBonus: 38 });
    r = answer(r.state, (currentRound(r.state)!.answer + 1) % 3, 1000)!;
    expect(r.record).toMatchObject({ correct: false, speedBonus: 0 });
    r = answer(r.state, null, 11600)!;
    s = r.state;
    while (!isDone(s)) s = answer(s, currentRound(s)!.answer, 5800)!.state;
    expect(answer(s, 0, 1)).toBeNull();
    expect(summarize(s)).toEqual({ answered: 10, correct: 8, wrong: 1, timeouts: 1, accuracy: 80, speedBonus: 38 + 7 * 25, medianRtMs: 5800 });
  });
  it('gives the speed bonus from full at once to 0 at the limit', () => {
    expect(speedBonus(0, 8000)).toBe(50);
    expect(speedBonus(8000, 8000)).toBe(0);
  });
});
