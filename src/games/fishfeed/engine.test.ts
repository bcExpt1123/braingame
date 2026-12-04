import { describe, expect, it } from 'vitest';
import { createGame, fedCount, feed, fishLength, nextLevel, POND_HEIGHT, spawnFish, speedFactor, summarize, swim, type FishFeedState } from './engine';
import { describeSettings, MAX_FISH, MIN_FISH, normalizeSettings } from './settings';

/** Deterministic RNG (mulberry32). */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Feeds every fish once, with `doubles` double feeds on fish 0 first. */
function clear(s: FishFeedState, doubles = 0) {
  let r = feed(s, 0, 100);
  for (let i = 0; i < doubles; i++) r = feed(r.state, 0, 200);
  for (let id = 1; id < s.fed.length; id++) r = feed(r.state, id, 1000 + id);
  return r;
}

describe('fish', () => {
  it('spawn inside the pond, spread out', () => {
    for (const n of [3, 8, 12]) {
      const len = fishLength(n);
      const fish = spawnFish(n, seeded(n));
      expect(fish).toHaveLength(n);
      for (const f of fish) {
        expect(f.x).toBeGreaterThanOrEqual(len / 2);
        expect(f.x).toBeLessThanOrEqual(1 - len / 2);
        expect(f.y).toBeGreaterThanOrEqual(len / 4);
        expect(f.y).toBeLessThanOrEqual(POND_HEIGHT - len / 4);
        expect(f.pace).toBeGreaterThanOrEqual(0.85);
        expect(f.pace).toBeLessThanOrEqual(1.15);
      }
    }
  });
  it('swim at their pace and stay in the pond however long they swim', () => {
    const rng = seeded(9);
    let fish = spawnFish(8, rng);
    const len = fishLength(8);
    for (let i = 0; i < 2000; i++) {
      fish = swim(fish, 0.05, 0.3, rng);
      for (const f of fish) {
        expect(f.x).toBeGreaterThanOrEqual(len / 2 - 1e-9);
        expect(f.x).toBeLessThanOrEqual(1 - len / 2 + 1e-9);
        expect(f.y).toBeGreaterThanOrEqual(len / 4 - 1e-9);
        expect(f.y).toBeLessThanOrEqual(POND_HEIGHT - len / 4 + 1e-9);
      }
    }
    // Away from the edges, a short swim covers speed × pace × time.
    const one = [{ x: 0.5, y: 0.35, angle: 0, turn: 0, pace: 1.1 }];
    const moved = swim(one, 0.02, 0.2, () => 0.5)[0];
    expect(moved.x - 0.5).toBeCloseTo(0.2 * 1.1 * 0.02);
  });
  it('turn back from an edge', () => {
    const f = swim([{ x: 0.99, y: 0.3, angle: 0, turn: 0, pace: 1 }], 0.02, 0.2, () => 0.5)[0];
    expect(Math.cos(f.angle)).toBeLessThan(0);
  });
});

describe('feed', () => {
  const settings = normalizeSettings({ startFish: 4, rounds: 5 });

  it('feeds each fish once and counts a second feed as a double feed', () => {
    const s = createGame(settings);
    const a = feed(s, 2, 10);
    expect(a.outcome).toBe('fed');
    expect(fedCount(a.state)).toBe(1);
    const b = feed(a.state, 2, 20);
    expect(b.outcome).toBe('double');
    expect(b.state.doubleFeeds).toBe(1);
    expect(fedCount(b.state)).toBe(1);
    expect(feed(s, 4, 0).outcome).toBe('ignored');
    expect(feed(s, -1, 0).outcome).toBe('ignored');
  });
  it('clears the round when the last fish eats and sets up the next', () => {
    const r = clear(createGame(settings), 1);
    expect(r.outcome).toBe('cleared');
    expect(r.record).toEqual({ fish: 4, speedUps: 0, doubleFeeds: 1, timeMs: 1003 });
    // One double feed: adaptive keeps the same count.
    expect(r.state.fishCount).toBe(4);
    expect(r.state.fed).toEqual([false, false, false, false]);
    expect(r.state.doubleFeeds).toBe(0);
    expect(clear(r.state).state.fishCount).toBe(5);
    expect(clear(r.state, 2).state.fishCount).toBe(3);
  });
  it('ends after the last round', () => {
    let s = createGame(settings);
    for (let i = 0; i < 5; i++) s = clear(s).state;
    expect(s.over).toBe(true);
    expect(s.records.map((r) => r.fish)).toEqual([4, 5, 6, 7, 8]);
    expect(feed(s, 0, 0).outcome).toBe('ignored');
    expect(summarize(s.records)).toEqual({ rounds: 5, fishFed: 30, doubleFeeds: 0, cleanRounds: 5, maxFish: 8, fishSquares: 16 + 25 + 36 + 49 + 64 });
  });
});

describe('nextLevel', () => {
  it('grows every round when not adaptive, even with mistakes', () => {
    expect(nextLevel(5, 0, 3, false)).toEqual({ fish: 6, speedUps: 0 });
  });
  it('adapts: up after a clean round, same after one double feed, down after two', () => {
    expect(nextLevel(5, 0, 0, true)).toEqual({ fish: 6, speedUps: 0 });
    expect(nextLevel(5, 0, 1, true)).toEqual({ fish: 5, speedUps: 0 });
    expect(nextLevel(5, 0, 2, true)).toEqual({ fish: 4, speedUps: 0 });
    expect(nextLevel(MIN_FISH, 0, 4, true)).toEqual({ fish: MIN_FISH, speedUps: 0 });
  });
  it('speeds up past the most fish, and slows down before losing a fish', () => {
    expect(nextLevel(MAX_FISH, 0, 0, true)).toEqual({ fish: MAX_FISH, speedUps: 1 });
    expect(nextLevel(MAX_FISH, 2, 0, false)).toEqual({ fish: MAX_FISH, speedUps: 3 });
    expect(nextLevel(MAX_FISH, 2, 2, true)).toEqual({ fish: MAX_FISH, speedUps: 1 });
    expect(speedFactor(3)).toBeCloseTo(1.3);
  });
});

describe('settings', () => {
  it('normalizes and describes', () => {
    expect(normalizeSettings({ startFish: 20, speed: 'x', rounds: 7, adaptive: 'yes' })).toEqual({ startFish: 8, speed: 'normal', rounds: 8, adaptive: true });
    expect(describeSettings(normalizeSettings({ adaptive: false }))).toBe('from 4 fish · normal · 8 rounds · growing');
  });
});
