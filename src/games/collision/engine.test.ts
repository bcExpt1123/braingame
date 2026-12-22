import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  advance, choosePath, createGame, EXTRA_MAX, GROW_MS, hold, HOLD_MS, isOver, pathAllowed, segmentsCross, SIZE, speedOf, summarize, targetCount,
  type CollisionState, type Walker,
} from './engine';
import { describeSettings, normalizeSettings } from './settings';

const base = normalizeSettings({});

function walker(id: number, from: [number, number], to: [number, number]): Walker {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return { id, x: from[0], y: from[1], from: { x: from[0], y: from[1] }, to: { x: to[0], y: to[1] }, dx: (to[0] - from[0]) / len, dy: (to[1] - from[1]) / len, color: '#000', heldMs: 0 };
}

describe('geometry', () => {
  it('finds crossing segments', () => {
    expect(segmentsCross({ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 10, y: 0 })).toBe(true);
    expect(segmentsCross({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 5 }, { x: 10, y: 5 })).toBe(false);
  });
  it('refuses head-on and tailgating paths, and entries next to a walker', () => {
    const w = walker(0, [0, 50], [100, 50]);
    w.x = 50;
    expect(pathAllowed({ x: 100, y: 52 }, { x: 0, y: 49 }, [w])).toBe(false);
    expect(pathAllowed({ x: 0, y: 53 }, { x: 100, y: 55 }, [w])).toBe(false);
    expect(pathAllowed({ x: 50, y: 0 }, { x: 50, y: 100 }, [w])).toBe(true);
    expect(pathAllowed({ x: 50, y: 0 }, { x: 50, y: 100 }, [{ ...w, y: 8 }])).toBe(false);
  });
  it('prefers a path that crosses one already on the board', () => {
    const w = walker(0, [0, 50], [100, 50]);
    const rng = seededRng(2);
    let crossing = 0;
    for (let i = 0; i < 50; i++) {
      const p = choosePath([w], rng)!;
      if (segmentsCross(p.from, p.to, w, w.to)) crossing++;
    }
    expect(crossing).toBeGreaterThan(45);
  });
});

describe('a round', () => {
  it('adds walkers up to the target, which grows over time', () => {
    expect(targetCount(base, 0)).toBe(3);
    expect(targetCount(base, GROW_MS * 2 + 1)).toBe(5);
    expect(targetCount(base, GROW_MS * 99)).toBe(3 + EXTRA_MAX);
    let s = createGame();
    s = advance(s, 5000, base, seededRng(1)).state;
    expect(s.walkers.length).toBeGreaterThanOrEqual(2);
  });
  it('lets walkers reach their exit when nothing is in the way', () => {
    let s: CollisionState = { ...createGame(), walkers: [walker(0, [0, 50], [SIZE, 50])], nextId: 1, spawnWaitMs: 1e9 };
    const cross = SIZE / speedOf(base);
    s = advance(s, cross + 100, base, seededRng(1)).state;
    expect(s.exits).toBe(1);
    expect(s.walkers).toHaveLength(0);
  });
  it('removes both walkers when they collide, and a stop can prevent it', () => {
    const pair = () => ({ ...createGame(), walkers: [walker(0, [0, 50], [SIZE, 50]), walker(1, [50, 0], [50, SIZE])], nextId: 2, spawnWaitMs: 1e9 });
    const crash = advance(pair(), 8000, base, seededRng(1));
    expect(crash.state.collisions).toBe(1);
    expect(crash.events.some((e) => e.type === 'collision')).toBe(true);
    // Stop walker 1 when walker 0 is 12 units from the middle; walker 0 passes first.
    let s = advance(pair(), (38 / speedOf(base)), base, seededRng(1)).state;
    s = hold(s, 1);
    expect(s.walkers[1].heldMs).toBe(HOLD_MS);
    expect(s.holds).toBe(1);
    s = advance(s, 12000, base, seededRng(1)).state;
    expect(s.collisions).toBe(0);
    expect(s.exits).toBe(2);
  });
  it('ends at the set length, and plays the same for the same seed', () => {
    const run = () => {
      let s = createGame();
      for (let i = 0; i < 2000 && !isOver(s, base); i++) s = advance(s, 50, base, rngA).state;
      return s;
    };
    let rngA = seededRng(7);
    const a = run();
    rngA = seededRng(7);
    const b = run();
    expect(a.playedMs).toBe(base.lengthSec * 1000);
    expect(a.exits + a.collisions).toBeGreaterThan(5);
    expect(b).toEqual(a);
  });
  it('summarizes', () => {
    expect(summarize({ ...createGame(), exits: 8, collisions: 1, holds: 5 })).toEqual({ exits: 8, collisions: 1, holds: 5, safeRate: 80 });
    expect(summarize(createGame()).safeRate).toBe(100);
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ start: 9, speed: 'fast', lengthSec: '180' })).toEqual({ start: 3, speed: 'fast', lengthSec: 180 });
    expect(describeSettings(base)).toBe('3 walkers · normal · 90 s');
  });
});
