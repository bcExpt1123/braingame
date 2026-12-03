import { describe, expect, it } from 'vitest';
import { makeProblem } from '../quickmath/engine';
import {
  canAutoSubmit,
  createGame,
  depthOf,
  dropText,
  fallMsFor,
  LANES,
  LEAD_MS,
  levelFor,
  MAX_LEVEL,
  MIN_FALL_MS,
  problemLevelFor,
  spawnGapFor,
  step,
  submit,
  summarize,
  type Drop,
  type FallingState,
} from './engine';
import { describeSettings, normalizeSettings } from './settings';

/** Deterministic RNG (mulberry32) so problems are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const drop = (id: number, answer: number, spawnAt: number, fallMs = 9000, lane = 0, level = 1): Drop => ({
  id, problem: makeProblem('add', 1, 'c', seeded(id)), answer, lane, spawnAt, fallMs, level,
});

/** Runs the clock from `from` to `to` in 50 ms steps. */
function run(s: FallingState, from: number, to: number, rng = seeded(1)) {
  for (let t = from; t <= to; t += 50) s = step(s, t, rng).state;
  return s;
}

describe('levels and speeds', () => {
  it('levels up every 4 drops, up to 10', () => {
    expect(levelFor(0)).toBe(1);
    expect(levelFor(3)).toBe(1);
    expect(levelFor(4)).toBe(2);
    expect(levelFor(100)).toBe(MAX_LEVEL);
  });
  it('falls faster each level, never below the floor, and drops come closer together', () => {
    expect(fallMsFor(9000, 1)).toBe(9000);
    expect(fallMsFor(9000, 2)).toBe(8280);
    expect(fallMsFor(7000, 10)).toBe(MIN_FALL_MS);
    expect(spawnGapFor(9000, 1)).toBe(4500);
    expect(spawnGapFor(4000, 10)).toBe(Math.round(4000 * 0.23));
    expect(problemLevelFor(1)).toBe(1);
    expect(problemLevelFor(4)).toBe(2);
    expect(problemLevelFor(10)).toBe(5);
  });
  it('measures how far a drop has fallen', () => {
    const d = drop(1, 5, 1000, 4000);
    expect(depthOf(d, 0)).toBe(0);
    expect(depthOf(d, 3000)).toBe(0.5);
    expect(depthOf(d, 9000)).toBe(1);
  });
});

describe('step', () => {
  it('spawns the first drop after the lead-in, then more on a timer, with distinct answers and lanes in range', () => {
    let s = createGame(normalizeSettings({ ops: 'mixed' }));
    expect(step(s, LEAD_MS - 1).spawned).toBeUndefined();
    const r = step(s, LEAD_MS, seeded(2));
    expect(r.spawned).toMatchObject({ id: 1, spawnAt: LEAD_MS, fallMs: 9000, level: 1 });
    s = run(r.state, LEAD_MS + 50, LEAD_MS + 8000, seeded(3));
    expect(s.drops).toHaveLength(2); // one every 4.5 s
    expect(new Set(s.drops.map((d) => d.answer)).size).toBe(s.drops.length);
    expect(s.drops.every((d) => d.lane >= 0 && d.lane < LANES)).toBe(true);
    const calc = { add: (a: number, b: number) => a + b, sub: (a: number, b: number) => a - b, mul: (a: number, b: number) => a * b, div: (a: number, b: number) => a / b };
    expect(s.drops.every((d) => d.answer === calc[d.problem.op](d.problem.a, d.problem.b) && !dropText(d.problem).includes('?'))).toBe(true);
  });
  it('spawns again soon when the screen is cleared', () => {
    let s = step(createGame(normalizeSettings({})), LEAD_MS, seeded(4)).state;
    s = submit(s, s.drops[0].answer, 1000).state;
    expect(s.drops).toHaveLength(0);
    // The first step on an empty screen brings the next drop forward to LEAD_MS from then.
    s = step(s, 1000).state;
    expect(s.nextSpawnAt).toBe(1000 + LEAD_MS);
    expect(step(s, 1000 + LEAD_MS - 1).spawned).toBeUndefined();
    expect(step(s, 1000 + LEAD_MS).spawned).toBeDefined();
  });
  it('takes a life for each drop that lands, in landing order, and ends the game at zero', () => {
    const base = createGame(normalizeSettings({ lives: 3 }));
    const s: FallingState = { ...base, livesLeft: 2, nextSpawnAt: 1e9, drops: [drop(1, 11, 0, 5000), drop(2, 12, 500, 4000), drop(3, 13, 0, 9000)] };
    const r = step(s, 4600);
    expect(r.landed.map((m) => m.answer)).toEqual([12]);
    expect(r.state.livesLeft).toBe(1);
    const end = step(r.state, 5000);
    expect(end.landed.map((m) => m.answer)).toEqual([11]);
    expect(end.state.over).toBe(true);
    expect(end.state.drops.map((d) => d.id)).toEqual([3]); // left on screen, frozen
    expect(step(end.state, 99999).landed).toEqual([]);
    expect(summarize(end.state).missed).toBe(2);
  });
});

describe('submit', () => {
  const base = createGame(normalizeSettings({}));
  it('clears the drop with that answer and pays more the higher it is', () => {
    const s: FallingState = { ...base, drops: [drop(1, 12, 0, 8000), drop(2, 7, 1000, 8000)] };
    const r = submit(s, 12, 2000);
    expect(r.outcome).toBe('cleared');
    expect(r.record).toMatchObject({ answer: 12, level: 1, timeMs: 2000, depth: 0.25, base: 10, early: 8 });
    expect(r.record!.text).toMatch(/= 12$/);
    expect(r.state.drops.map((d) => d.id)).toEqual([2]);
  });
  it('clears the one landing first when two drops share an answer', () => {
    const s: FallingState = { ...base, drops: [drop(1, 9, 0, 9000), drop(2, 9, 1000, 5000)] };
    expect(submit(s, 9, 3000).state.drops.map((d) => d.id)).toEqual([1]);
  });
  it('counts an answer no drop has as wrong, and ignores input after the game', () => {
    const s: FallingState = { ...base, drops: [drop(1, 12, 0)] };
    const r = submit(s, 5, 100);
    expect(r.outcome).toBe('wrong');
    expect(r.state.wrong).toBe(1);
    expect(submit({ ...s, over: true }, 12, 100).outcome).toBe('ignored');
  });
});

describe('canAutoSubmit', () => {
  it('takes a right answer at once unless another answer starts with it', () => {
    const s = { drops: [drop(1, 12, 0), drop(2, 7, 0), drop(3, 125, 0)] };
    expect(canAutoSubmit(s, '7')).toBe(true);
    expect(canAutoSubmit(s, '1')).toBe(false); // no drop is 1
    expect(canAutoSubmit(s, '12')).toBe(false); // could become 125
    expect(canAutoSubmit(s, '125')).toBe(true);
    expect(canAutoSubmit(s, '')).toBe(false);
  });
});

describe('summarize', () => {
  it('adds up base and early points, accuracy, highest level and mean time', () => {
    const base = createGame(normalizeSettings({}));
    let s: FallingState = { ...base, drops: [drop(1, 10, 0, 8000), drop(2, 20, 0, 8000)] };
    s = submit(s, 10, 0).state; // top: 10 + 10
    s = submit(s, 99, 100).state; // wrong
    s = submit(s, 20, 6000).state; // 75% down: 10 + 3
    expect(summarize(s)).toEqual({ cleared: 2, missed: 0, wrong: 1, accuracy: 67, basePoints: 20, earlyPoints: 13, maxLevel: 1, meanTimeMs: 3000 });
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ ops: 'pow', speed: 'warp', lives: 2 })).toEqual({ ops: 'addsub', speed: 'normal', lives: 3 });
    expect(normalizeSettings({ ops: 'muldiv', speed: 'fast', lives: '1' })).toEqual({ ops: 'muldiv', speed: 'fast', lives: 1 });
    expect(describeSettings(normalizeSettings({ lives: 1 }))).toBe('Add and subtract · normal · 1 life');
  });
});
