import { describe, expect, it } from 'vitest';
import {
  buildPattern,
  cellLabel,
  cellsText,
  colLetter,
  createGame,
  gridFor,
  MAX_GRID,
  MAX_TILES,
  MIN_TILES,
  nextTiles,
  summarize,
  tap,
  type BoardRecord,
  type FlashGridState,
} from './engine';
import { describeSettings, MAX_FILL, normalizeSettings, showMsOf, showsLabels } from './settings';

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

const LIMITS = { minTiles: MIN_TILES, maxGrid: MAX_GRID };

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
    expect(nextTiles(4, true, LIMITS)).toBe(5);
    expect(nextTiles(4, false, LIMITS)).toBe(3);
    expect(nextTiles(MIN_TILES, false, LIMITS)).toBe(MIN_TILES);
    expect(nextTiles(MAX_TILES, true, LIMITS)).toBe(MAX_TILES);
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

describe('custom games', () => {
  const game = (r: object, seed = 7) => createGame(normalizeSettings({ mode: 'custom', ...r }), seeded(seed));
  it('starts on the chosen grid and grows it past the standard limit, up to 10×10', () => {
    const s = game({ grid: 7, startTiles: 19 });
    expect(s.grid).toBe(7);
    const next = solve(s).state;
    expect(next).toMatchObject({ tiles: 20, grid: 8 });
    const full = solve(game({ grid: 10, startTiles: 40 })).state;
    expect(full).toMatchObject({ tiles: 40, grid: 10 });
    expect(full.pattern).toHaveLength(40);
  });
  it('can start below 3 tiles, and mistakes do not go below that start', () => {
    const s = game({ grid: 3, startTiles: 1 });
    expect(s).toMatchObject({ tiles: 1, grid: 3 });
    expect(tap(s, offCell(s), 10).state.tiles).toBe(1);
    expect(tap(s, s.pattern[0], 10).state.tiles).toBe(2);
  });
  it('can be a single board', () => {
    const r = solve(game({ boards: 1 }));
    expect(r.state.over).toBe(true);
    expect(r.state.records).toHaveLength(1);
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
    expect(normalizeSettings({ startTiles: 9, grid: 9, show: 'flash', boards: 99 })).toEqual({
      mode: 'standard', startTiles: 6, grid: 4, show: 'normal', showMs: 1200, boards: 12, labels: 'auto',
    });
    expect(normalizeSettings({ startTiles: 1, grid: '6', boards: '15', show: 'short' })).toEqual({
      mode: 'standard', startTiles: 3, grid: 6, show: 'short', showMs: 800, boards: 15, labels: 'auto',
    });
    expect(describeSettings(normalizeSettings({}))).toBe('12 boards · from 3 tiles · 4×4 · normal show');
  });
  it('clamps custom settings to their own ranges', () => {
    const custom = (r: object) => normalizeSettings({ mode: 'custom', ...r });
    expect(custom({ boards: 25, startTiles: 12, grid: 8, showMs: 2500 })).toEqual({
      mode: 'custom', startTiles: 12, grid: 8, show: 'custom', showMs: 2500, boards: 25, labels: 'auto',
    });
    expect(custom({ boards: 0, startTiles: 0, grid: 1, showMs: 1 })).toMatchObject({ boards: 1, startTiles: 1, grid: 3, showMs: 100 });
    expect(custom({ boards: 999, startTiles: 999, grid: 99, showMs: 1e9 })).toMatchObject({ boards: 50, startTiles: 40, grid: 10, showMs: 30_000 });
    expect(custom({ startTiles: 10, grid: 4 }).startTiles).toBe(6); // must fit the starting grid
    expect(custom({ showMs: 'x' }).showMs).toBe(1200);
    // Standard choices carry over, and custom ones snap back to a standard game.
    expect(normalizeSettings({ ...normalizeSettings({ show: 'short' }), mode: 'custom' })).toMatchObject({ show: 'custom', showMs: 800 });
    expect(normalizeSettings({ ...custom({ grid: 10, startTiles: 30, boards: 7 }), mode: 'standard' })).toMatchObject({
      startTiles: 6, grid: 4, show: 'normal', showMs: 1200, boards: 12,
    });
  });
  it('has an unlimited show time in both modes', () => {
    expect(showMsOf(normalizeSettings({ show: 'unlimited' }))).toBeNull();
    expect(showMsOf(normalizeSettings({ mode: 'custom', show: 'unlimited' }))).toBeNull();
    expect(showMsOf(normalizeSettings({ show: 'long' }))).toBe(1800);
    // The unused time does not make two equal games look different.
    expect(normalizeSettings({ mode: 'custom', show: 'unlimited', showMs: 5000 })).toEqual(normalizeSettings({ mode: 'custom', show: 'unlimited', showMs: 300 }));
  });
  it('describes custom games', () => {
    expect(describeSettings(normalizeSettings({ mode: 'custom', boards: 1, startTiles: 1, grid: 8, showMs: 2500 }))).toBe('Custom · 1 board · from 1 tile · 8×8 · 2.5 s show');
    expect(describeSettings(normalizeSettings({ show: 'unlimited', labels: 'off' }))).toBe('12 boards · from 3 tiles · 4×4 · unlimited show · labels off');
  });
  it('labels large grids unless told otherwise', () => {
    expect([showsLabels('auto', 6), showsLabels('auto', 7), showsLabels('on', 4), showsLabels('off', 10)]).toEqual([false, true, true, false]);
    expect(normalizeSettings({ labels: 'maybe' }).labels).toBe('auto');
  });
  it('names cells by column letter and row number', () => {
    expect(cellLabel(4, 0)).toBe('A1');
    expect(cellLabel(5, 7)).toBe('C2');
    expect(cellsText(4, [0, 15])).toBe('A1 D4');
    expect(colLetter(9)).toBe('J');
    expect(cellLabel(10, 99)).toBe('J10');
    expect(cellsText(4, [])).toBe('—');
  });
});
