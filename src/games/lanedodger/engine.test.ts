import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  advance, createGame, HIT_REACH, isOver, isReachable, isStumbling, makeRow, metersOf, NEAR_MISS_MS, SPAWN_AHEAD, STUMBLE_MS, summarize, switchLane,
  type Row, type RunState,
} from './engine';
import { DEFAULT_SETTINGS, normalizeSettings, REDUCED_MOTION_SPEED, speedAt } from './settings';

const S = DEFAULT_SETTINGS; // 3 lanes, 60 s, medium (190 units/s)
const row = (z: number, blocked: boolean[]): Row => ({ id: 1, z, blocked, hitLane: null, nearMs: null, passed: false });
/** A run with only the given rows, none to come. */
const withRows = (rows: Row[], extra: Partial<RunState> = {}): RunState => ({ ...createGame(S), rows, nextRowZ: 1e9, ...extra });

describe('lane dodger rows', () => {
  it('always leaves an open lane one switch away or less', () => {
    for (const lanes of [3, 4, 5]) {
      const rng = seededRng(lanes);
      let prev = Array<boolean>(lanes).fill(true).map((_, i) => i !== 1);
      for (let i = 0; i < 2000; i++) {
        const next = makeRow(prev, i % lanes, rng);
        expect(next).toHaveLength(lanes);
        expect(next.some((b) => b)).toBe(true);
        expect(next.some((b) => !b)).toBe(true);
        expect(isReachable(prev, next)).toBe(true);
        prev = next;
      }
    }
  });
  it('knows an unreachable row', () => {
    expect(isReachable([false, true, true], [true, true, false])).toBe(false);
    expect(isReachable([false, true, true], [true, false, true])).toBe(true);
  });
  it('blocks the runner’s lane more often than not', () => {
    const rng = seededRng(9);
    let n = 0;
    for (let i = 0; i < 1000; i++) if (makeRow([false, false, false, false], 2, rng)[2]) n++;
    expect(n).toBeGreaterThan(650);
  });
});

describe('lane dodger run', () => {
  it('speeds up evenly to twice the start, or stays steady with reduced motion', () => {
    expect(speedAt(S, 0)).toBe(190);
    expect(speedAt(S, 30_000)).toBe(285);
    expect(speedAt(S, 60_000)).toBe(380);
    expect(speedAt(S, 30_000, true)).toBe(REDUCED_MOTION_SPEED);
  });
  it('plays the same at any frame rate and stops at the end', () => {
    const play = (dt: number) => {
      let s = createGame(S);
      const rng = seededRng(5);
      while (!isOver(s, S)) s = advance(s, dt, S, { rng }).state;
      return summarize(s);
    };
    const a = play(1000 / 60);
    const b = play(50);
    expect(b.hits).toBe(a.hits);
    expect(b.rows).toBe(a.rows);
    expect(Math.abs(a.meters - b.meters)).toBeLessThanOrEqual(1);
    const s = advance(createGame(S), 1e6, S, { rng: seededRng(1) }).state;
    expect(s.playedMs).toBeCloseTo(60_000);
    expect(advance(s, 100, S).state.s).toBe(s.s);
  });
  it('can be finished without a hit by a player who looks one row ahead', () => {
    for (const lanes of [3, 4, 5]) {
      const set = normalizeSettings({ lanes, startSpeed: 'fast', lengthSec: 60 });
      const rng = seededRng(40 + lanes);
      let s = createGame(set);
      while (!isOver(s, set)) {
        s = advance(s, 10, set, { rng }).state;
        // Never steps sideways while beside a row, and switches at most once per row.
        const beside = s.rows.some((r) => Math.abs(r.z - s.s) < HIT_REACH + 8);
        const next = s.rows.find((r) => r.z - s.s >= HIT_REACH);
        if (!beside && next?.blocked[s.lane]) {
          const dir = next.blocked[s.lane - 1] === false ? -1 : 1;
          s = switchLane(s, dir, set).state;
        }
      }
      expect(s.hits).toBe(0);
      expect(s.rowsPassed).toBeGreaterThan(60);
    }
  });
  it('stumbles after a hit: once per row, and no distance counts meanwhile', () => {
    let s = withRows([row(60, [false, true, false])]);
    const r = advance(s, 400, S);
    s = r.state;
    expect(r.events.map((e) => e.type)).toEqual(['hit']);
    expect(isStumbling(s)).toBe(true);
    const run = s.run;
    s = advance(s, STUMBLE_MS / 2, S).state;
    expect(s.run).toBe(run);
    s = advance(s, STUMBLE_MS, S).state;
    expect(s.hits).toBe(1);
    expect(s.run).toBeGreaterThan(run);
    expect(summarize(s)).toMatchObject({ rows: 1, dodged: 0, hits: 1, bestClean: 0 });
  });
  it('counts stepping sideways into an obstacle as a hit', () => {
    const r = switchLane(withRows([row(0, [true, false, false])]), -1, S);
    expect(r.state.hits).toBe(1);
    expect(r.events[0]).toMatchObject({ type: 'hit', lane: 0 });
  });
  it('moves one lane at a time and stops at the edges', () => {
    let s = createGame(S);
    expect(s.lane).toBe(1);
    s = switchLane(s, 1, S).state;
    expect(s.lane).toBe(2);
    expect(switchLane(s, 1, S).state).toBe(s);
  });
});

describe('lane dodger near misses', () => {
  // 0.19 units per ms at the start: this row would hit in `ms`.
  const zFor = (ms: number) => HIT_REACH + ms * 0.19;
  const at = (ms: number, extra: Partial<RunState> = {}) => withRows([row(zFor(ms), [false, true, true])], { playedMs: 0, laneSinceMs: -1000, ...extra });

  it('counts a last-moment dodge once the row is behind', () => {
    let s = switchLane(at(200), -1, S).state;
    expect(s.nearMisses).toBe(0);
    const r = advance(s, 800, S);
    s = r.state;
    expect(r.events).toEqual([expect.objectContaining({ type: 'near_miss', spareMs: 200 })]);
    expect(summarize(s)).toMatchObject({ nearMisses: 1, medianSpareMs: 200, hits: 0, dodged: 1, bestClean: 1 });
  });
  it('does not count an early switch', () => {
    const s = switchLane(at(NEAR_MISS_MS + 50), -1, S).state;
    expect(advance(s, 1000, S).state.nearMisses).toBe(0);
  });
  it('does not count hopping in and straight out, or a dodge that ends in a hit', () => {
    const hop = switchLane(at(200, { laneSinceMs: -100 }), -1, S).state;
    expect(advance(hop, 800, S).state.nearMisses).toBe(0);
    let back = switchLane(at(200), -1, S).state;
    back = switchLane(back, 1, S).state;
    const s = advance(back, 800, S).state;
    expect(s.hits).toBe(1);
    expect(s.nearMisses).toBe(0);
  });
});

describe('lane dodger settings', () => {
  it('normalizes unknown values', () => {
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ lanes: 9, lengthSec: 61, startSpeed: 'warp' })).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ lanes: '5', lengthSec: 180, startSpeed: 'fast' })).toEqual({ lanes: 5, lengthSec: 180, startSpeed: 'fast' });
  });
  it('starts with a clear track and counts whole meters', () => {
    expect(createGame(S).nextRowZ).toBeGreaterThan(SPAWN_AHEAD);
    expect(metersOf(199)).toBe(9);
  });
});
