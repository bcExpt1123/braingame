import { describe, expect, it } from 'vitest';
import {
  buildPath,
  createGame,
  expectedOrder,
  hopsRight,
  landingNumbers,
  layoutFor,
  MAX_LENGTH,
  MIN_LENGTH,
  nextLength,
  pathText,
  placeStones,
  POND_ASPECT,
  REPEAT_FROM,
  stoneSize,
  summarize,
  tap,
  type SteppingState,
} from './engine';
import { hopperAt } from './SteppingGame';
import { describeSettings, normalizeSettings, STONE_COUNTS } from './settings';

/** Deterministic RNG (mulberry32) so layouts and paths are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Taps the whole expected answer; returns the last result. */
function retrace(s: SteppingState, rng = seeded(1)) {
  let r: ReturnType<typeof tap> = { state: s, outcome: 'ignored' };
  for (const stone of expectedOrder(s)) r = tap(r.state, stone, 1000, rng);
  return r;
}

/** Taps a wrong stone after `right` right ones. */
function slip(s: SteppingState, right = 0, rng = seeded(2)) {
  let cur = s;
  const want = expectedOrder(s);
  for (let i = 0; i < right; i++) cur = tap(cur, want[i], 100, rng).state;
  return tap(cur, (want[right] + 1) % s.stoneCount, 500, rng);
}

describe('placeStones', () => {
  it('keeps every stone inside the pond and never lets two overlap', () => {
    for (const count of STONE_COUNTS) {
      const d = stoneSize(count);
      for (let seed = 0; seed < 40; seed++) {
        const stones = placeStones(count, seeded(seed));
        expect(stones).toHaveLength(count);
        for (const s of stones) {
          // Fractions of the width (x) and height (y): the whole stone stays in.
          expect(s.x - d / 2).toBeGreaterThanOrEqual(0);
          expect(s.x + d / 2).toBeLessThanOrEqual(1);
          expect(s.y - (d / 2) * POND_ASPECT).toBeGreaterThanOrEqual(-1e-9);
          expect(s.y + (d / 2) * POND_ASPECT).toBeLessThanOrEqual(1 + 1e-9);
        }
        for (let i = 0; i < count; i++) {
          for (let j = i + 1; j < count; j++) {
            const dx = stones[i].x - stones[j].x;
            const dy = (stones[i].y - stones[j].y) / POND_ASPECT;
            expect(Math.hypot(dx, dy)).toBeGreaterThan(d);
          }
        }
      }
    }
  });
  it('leaves spare cells so layouts differ, with stones big enough to tap', () => {
    for (const count of STONE_COUNTS) {
      const { cols, rows } = layoutFor(count);
      expect(cols * rows).toBeGreaterThan(count);
      // At least a ninth of the pond width (about 40 px on a phone).
      expect(stoneSize(count)).toBeGreaterThan(0.11);
    }
    expect(placeStones(10, seeded(1))).not.toEqual(placeStones(10, seeded(2)));
  });
});

describe('buildPath', () => {
  it('never stays on a stone and has no repeats below REPEAT_FROM', () => {
    for (let seed = 0; seed < 50; seed++) {
      for (let len = MIN_LENGTH; len < REPEAT_FROM; len++) {
        const p = buildPath(len, 6, seeded(seed));
        expect(p).toHaveLength(len);
        expect(new Set(p).size).toBe(len);
      }
      const long = buildPath(MAX_LENGTH, 6, seeded(seed));
      long.forEach((s, i) => {
        expect(s).toBeGreaterThanOrEqual(0);
        expect(s).toBeLessThan(6);
        if (i > 0) expect(s).not.toBe(long[i - 1]);
        if (i > 1) expect(s).not.toBe(long[i - 2]);
      });
    }
  });
  it('sometimes comes back to a stone on longer paths', () => {
    let repeats = 0;
    for (let seed = 0; seed < 100; seed++) {
      const p = buildPath(7, 16, seeded(seed));
      if (new Set(p).size < p.length) repeats++;
    }
    expect(repeats).toBeGreaterThan(20);
    expect(repeats).toBeLessThan(100);
  });
});

describe('tap', () => {
  // 4 paths is not a menu option, but keeps the test short.
  const settings = { ...normalizeSettings({ startLength: 3, stones: 10 }), paths: 4 };

  it('makes the next path a hop longer after a retraced path and moves the stones', () => {
    const s = createGame(settings, seeded(3));
    const r = retrace(s);
    expect(r.outcome).toBe('done');
    expect(r.record).toMatchObject({ length: 3, correct: true, path: s.path, stones: s.stones, timeMs: 1000 });
    expect(r.state.length).toBe(4);
    expect(r.state.path).toHaveLength(4);
    expect(r.state.input).toEqual([]);
    expect(r.state.stones).not.toEqual(s.stones);
  });
  it('ends the path on a wrong tap and makes the next one a hop shorter, never below the minimum', () => {
    const s = createGame(settings, seeded(4));
    const r = slip(s, 1);
    expect(r.outcome).toBe('wrong');
    expect(r.record?.entered).toHaveLength(2);
    expect(hopsRight(r.record!)).toBe(1);
    expect(r.state.length).toBe(2);
    expect(slip(r.state).state.length).toBe(MIN_LENGTH);
    expect(nextLength(MAX_LENGTH, true)).toBe(MAX_LENGTH);
  });
  it('checks the reverse order', () => {
    const s = createGame({ ...settings, order: 'reverse' }, seeded(5));
    expect(expectedOrder(s)).toEqual([...s.path].reverse());
    expect(tap(s, s.path[s.path.length - 1], 1).outcome).toBe('progress');
    expect(retrace(s).outcome).toBe('done');
  });
  it('ignores bad stones and ends after the last path', () => {
    let s = createGame(settings, seeded(6));
    expect(tap(s, -1, 0).outcome).toBe('ignored');
    expect(tap(s, 10, 0).outcome).toBe('ignored');
    expect(tap(s, 1.5, 0).outcome).toBe('ignored');
    for (let i = 0; i < 3; i++) s = (i % 2 ? slip(s) : retrace(s)).state;
    expect(s.over).toBe(false);
    const last = retrace(s);
    expect(last.state.over).toBe(true);
    expect(last.state.records).toHaveLength(4);
    expect(tap(last.state, 0, 0).outcome).toBe('ignored');
  });
});

describe('summarize', () => {
  it('counts paths, the longest one and every right tap', () => {
    let s = createGame(normalizeSettings({ startLength: 3, paths: 8 }), seeded(7));
    s = retrace(s).state; // 3 ✓
    s = retrace(s).state; // 4 ✓
    s = slip(s, 2).state; // 5 ✗ after 2 right
    s = retrace(s).state; // 4 ✓
    const sum = summarize(s.records);
    expect(sum).toEqual({ paths: 4, completed: 3, mistakes: 1, longest: 4, completedLengths: [3, 4, 4], partialHops: 2, hopsRecalled: 13 });
  });
});

describe('helpers', () => {
  it('writes paths with 1-based stones and numbers repeated landings', () => {
    expect(pathText([0, 4, 2])).toBe('1 → 5 → 3');
    expect(landingNumbers([3, 1, 3]).get(3)).toEqual([1, 3]);
  });
  it('moves the hopper between stones and lands it on each in turn', () => {
    const s = { stones: [{ x: 0.1, y: 0.1 }, { x: 0.9, y: 0.9 }], path: [0, 1] };
    expect(hopperAt(s, 0, 1000, false)).toEqual({ x: 0.1, y: 0.1, lift: 0, landing: 0 });
    const mid = hopperAt(s, 1000 + 225, 1000, false); // half of the hop
    expect(mid.x).toBeCloseTo(0.5);
    expect(mid.lift).toBeCloseTo(1);
    expect(mid.landing).toBe(0);
    expect(hopperAt(s, 1600, 1000, false)).toEqual({ x: 0.9, y: 0.9, lift: 0, landing: 1 });
    // Reduced motion: no glide, straight to the next stone.
    expect(hopperAt(s, 1100, 1000, true)).toEqual({ x: 0.9, y: 0.9, lift: 0, landing: 1 });
  });
  it('normalizes and describes settings', () => {
    expect(normalizeSettings({ startLength: 9, stones: 7, paths: 100, speed: 'warp', order: 'x' })).toEqual({
      startLength: 6,
      stones: 10,
      paths: 12,
      speed: 'normal',
      order: 'forward',
    });
    expect(describeSettings(normalizeSettings({}))).toBe('10 stones · 12 paths · from 3 · normal · forward');
  });
});
