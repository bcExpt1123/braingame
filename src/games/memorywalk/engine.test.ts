import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { dealWalk, judge, matchTyped, OPTION_COUNT, optionsFor, pointsFor, recallOrder, summarize } from './engine';
import { STOPS, ROOMS, roomName } from './house';
import { ITEMS } from './items';

describe('house', () => {
  it('has 20 stops, each inside its own room, with distinct names', () => {
    expect(STOPS).toHaveLength(20);
    expect(new Set(STOPS.map((s) => s.name)).size).toBe(20);
    for (const s of STOPS) {
      const r = ROOMS.find((x) => x.id === s.room)!;
      expect(s.x).toBeGreaterThan(r.x);
      expect(s.x).toBeLessThan(r.x + r.w);
      expect(s.y).toBeGreaterThan(r.y);
      expect(s.y).toBeLessThan(r.y + r.h);
    }
  });
  it('visits each room once, in one stretch', () => {
    const order = STOPS.map((s) => s.room).filter((r, i, a) => i === 0 || a[i - 1] !== r);
    expect(order).toEqual(['hall', 'living', 'kitchen', 'bath', 'bed']);
  });
});

describe('dealing', () => {
  it('puts a different item at each stop', () => {
    const w = dealWalk(20, seededRng(1));
    expect(new Set(w).size).toBe(20);
    expect(w.every((i) => i >= 0 && i < ITEMS.length)).toBe(true);
  });
  it('asks forward, backward or in a random order, each stop once', () => {
    expect(recallOrder(5, 'forward')).toEqual([0, 1, 2, 3, 4]);
    expect(recallOrder(5, 'backward')).toEqual([4, 3, 2, 1, 0]);
    expect([...recallOrder(12, 'random', seededRng(2))].sort((a, b) => a - b)).toEqual(Array.from({ length: 12 }, (_, i) => i));
  });
  it('offers the right item, others from the walk and outsiders', () => {
    const rng = seededRng(3);
    for (const n of [5, 8, 20]) {
      const w = dealWalk(n, rng);
      for (let s = 0; s < n; s++) {
        const o = optionsFor(w, s, rng);
        expect(o).toHaveLength(OPTION_COUNT);
        expect(new Set(o).size).toBe(OPTION_COUNT);
        expect(o).toContain(w[s]);
        expect(o.filter((i) => w.includes(i) && i !== w[s]).length).toBe(3);
      }
    }
  });
});

describe('answers', () => {
  const walk = [0, 1, 2, 3, 4];
  it('gives partial credit for an item from another stop', () => {
    expect(judge(walk, 2, 2)).toBe('right');
    expect(judge(walk, 2, 4)).toBe('elsewhere');
    expect(judge(walk, 2, 30)).toBe('wrong');
    expect(judge(walk, 2, null)).toBe('wrong');
    expect([pointsFor('right'), pointsFor('elsewhere'), pointsFor('wrong')]).toEqual([10, 3, 0]);
  });
  it('matches typed names, with a typo allowed in longer names', () => {
    expect(matchTyped(' Balloon ')).toBe(0);
    expect(matchTyped('ballon')).toBe(0);
    expect(matchTyped('yoyo')).toBe(ITEMS.findIndex((i) => i.name === 'yo-yo'));
    expect(matchTyped('kee')).toBeNull();
    expect(matchTyped('')).toBeNull();
    expect(matchTyped('spaceship')).toBeNull();
  });
  it('summarizes by room in route order', () => {
    const s = summarize(
      [
        { stop: 4, item: 4, verdict: 'right', rtMs: 1 },
        { stop: 0, item: 0, verdict: 'right', rtMs: 1 },
        { stop: 1, item: 3, verdict: 'elsewhere', rtMs: 1 },
      ],
      (i) => roomName(STOPS[i].room),
    );
    expect(s).toMatchObject({ stops: 3, right: 2, elsewhere: 1, wrong: 0, points: 23 });
    expect(s.byRoom).toEqual([
      { room: 'Hall', right: 1, total: 2 },
      { room: 'Living room', right: 1, total: 1 },
    ]);
  });
});
