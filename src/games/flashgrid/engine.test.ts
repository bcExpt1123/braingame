import { describe, expect, it } from 'vitest';
import {
  buildPattern,
  cellLabel,
  cellsText,
  createGame,
  gridFor,
  MAX_FILL,
  MAX_GRID,
  MAX_TILES,
  MIN_TILES,
  nextTiles,
  summarize,
  tap,
  type BoardRecord,
  type FlashGridState,
} from './engine';
import { describeSettings, normalizeSettings } from './settings';

/** Deterministic RNG (mulberry32) so patterns are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Taps every lit tile; returns the last result. */
function solve(s: FlashGridState, rng = seeded(1)) {
  let r: ReturnType<typeof tap> = { state: s, outcome: 'ignored' };
  for (const c of s.pattern) r = tap(r.state, c, 900, rng);
  return r;
}

/** First cell that is not lit. */
const offCell = (s: FlashGridState) => Array.from({ length: s.grid * s.grid }, (_, i) => i).find((i) => !s.pattern.includes(i))!;

describe('gridFor and nextTiles', () => {
  it('keeps at least the starting grid and grows to fit the pattern within the fill limit', () => {
    expect(gridFor(3, 4)).toBe(4);
    expect(gridFor(6, 4)).toBe(4); // 16 × 0.4 = 6.4
    expect(gridFor(7, 4)).toBe(5);
    expect(gridFor(11, 4)).toBe(6);
    expect(gridFor(15, 4)).toBe(7);
    expect(gridFor(3, 6)).toBe(6);
    expect(gridFor(MAX_TILES, 4)).toBe(MAX_GRID);
    for (let t = MIN_TILES; t <= MAX_TILES; t++) {
      const g = gridFor(t, 4);
      expect(t).toBeLessThanOrEqual(Math.floor(g * g * MAX_FILL));
    }
  });
  it('adds a tile after a perfect board and removes one after a mistake, within limits', () => {
    expect(nextTiles(4, true)).toBe(5);
    expect(nextTiles(4, false)).toBe(3);
    expect(nextTiles(MIN_TILES, false)).toBe(MIN_TILES);
    expect(nextTiles(MAX_TILES, true)).toBe(MAX_TILES);
  });
});

describe('buildPattern', () => {
  it('picks distinct cells inside the grid, sorted', () => {
    for (let seed = 0; seed < 40; seed++) {
      const p = buildPattern(8, 5, seeded(seed));
      expect(p).toHaveLength(8);
      expect(new Set(p).size).toBe(8);
      expect(p.every((c) => c >= 0 && c < 25)).toBe(true);
      expect([...p].sort((a, b) => a - b)).toEqual(p);
    }
  });
});

describe('tap', () => {
  it('finds lit tiles and finishes a perfect board, which adds a tile', () => {
    const s = createGame(normalizeSettings({ startTiles: 3, boards: 8 }), seeded(2));
    expect(s.grid).toBe(4);
    expect(s.pattern).toHaveLength(3);
    const first = tap(s, s.pattern[0], 100);
    expect(first.outcome).toBe('hit');
    expect(first.record).toBeUndefined();
    expect(tap(first.state, s.pattern[0], 100).outcome).toBe('ignored'); // already tapped
    const r = solve(s);
    expect(r.record).toMatchObject({ board: 1, tiles: 3, grid: 4, perfect: true, wrong: [], timeMs: 900 });
    expect(r.state.tiles).toBe(4);
    expect(r.state.pattern).toHaveLength(4);
    expect(r.state.found).toEqual([]);
    expect(r.state.records).toHaveLength(1);
  });
  it('gives one tap per lit tile, and a mistake takes a tile away', () => {
    const s = createGame(normalizeSettings({ startTiles: 4 }), seeded(3));
    let r = tap(s, offCell(s), 50);
    expect(r.outcome).toBe('miss');
    expect(tap(r.state, offCell(s), 50).outcome).toBe('ignored'); // same wrong cell again
    for (const c of s.pattern.slice(0, 2)) r = tap(r.state, c, 50);
    expect(r.record).toBeUndefined();
    r = tap(r.state, s.pattern[2], 700);
    expect(r.record).toMatchObject({ perfect: false, tiles: 4 });
    expect(r.record!.found).toHaveLength(3);
    expect(r.record!.wrong).toHaveLength(1);
    expect(r.state.tiles).toBe(3);
  });
  it('ignores cells outside the grid', () => {
    const s = createGame(normalizeSettings({}), seeded(4));
    expect(tap(s, -1, 0).outcome).toBe('ignored');
    expect(tap(s, 16, 0).outcome).toBe('ignored');
    expect(tap(s, 1.5, 0).outcome).toBe('ignored');
  });
  it('grows the grid as patterns get bigger and ends after the last board', () => {
    let s = createGame(normalizeSettings({ startTiles: 6, boards: 8 }), seeded(5));
    const grids: number[] = [];
    let last: ReturnType<typeof tap> | undefined;
    while (!s.over) {
      grids.push(s.grid);
      last = solve(s);
      s = last.state;
    }
    expect(s.records).toHaveLength(8);
    expect(grids).toEqual([4, 5, 5, 5, 5, 6, 6, 6]);
    expect(s.records.map((r) => r.tiles)).toEqual([6, 7, 8, 9, 10, 11, 12, 13]);
    // The last board stays on screen.
    expect(s.found).toEqual(last!.record!.found);
    expect(tap(s, 0, 0).outcome).toBe('ignored');
  });
});

describe('summarize', () => {
  const rec = (tiles: number, found: number, wrong: number): BoardRecord => ({
    board: 1, tiles, grid: 4, pattern: [], found: Array(found).fill(0), wrong: Array(wrong).fill(0), perfect: wrong === 0, timeMs: 0,
  });
  it('counts boards, tiles, weighted tiles, best pattern and accuracy', () => {
    expect(summarize([rec(3, 3, 0), rec(4, 4, 0), rec(5, 3, 2), rec(4, 4, 0)])).toEqual({
      boards: 4,
      perfectBoards: 3,
      correctTiles: 14,
      wrongTaps: 2,
      weightedTiles: 9 + 16 + 15 + 16,
      bestTiles: 4,
      accuracy: 88,
    });
    expect(summarize([])).toMatchObject({ bestTiles: 0, accuracy: 0 });
  });
});

describe('settings and labels', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ startTiles: 9, grid: 9, show: 'flash', boards: 99 })).toEqual({ startTiles: 6, grid: 4, show: 'normal', boards: 12 });
    expect(normalizeSettings({ startTiles: 1, grid: '6', boards: '15', show: 'short' })).toEqual({ startTiles: 3, grid: 6, show: 'short', boards: 15 });
    expect(describeSettings(normalizeSettings({}))).toBe('12 boards · from 3 tiles · 4×4 · normal show');
  });
  it('names cells by row and column', () => {
    expect(cellLabel(4, 0)).toBe('r1c1');
    expect(cellLabel(5, 7)).toBe('r2c3');
    expect(cellsText(4, [0, 15])).toBe('r1c1 r4c4');
    expect(cellsText(4, [])).toBe('—');
  });
});
