import { describe, expect, it } from 'vitest';
import { chooseTargets, createGame, nextTargets, placeBalls, radiusFor, scoreRound, step, summarize, type Ball, type RoundResult } from './engine';
import { describeSettings, maxTargetsFor, normalizeSettings, ROUNDS } from './settings';

/** Deterministic RNG (mulberry32) so runs are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const minGap = (balls: Ball[]) => {
  let m = Infinity;
  for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) m = Math.min(m, Math.hypot(balls[i].x - balls[j].x, balls[i].y - balls[j].y));
  return m;
};

describe('placeBalls', () => {
  it('places every ball inside the arena, apart from the others, at the set speed', () => {
    for (const n of [6, 10, 14]) {
      const r = radiusFor(n);
      const balls = placeBalls(n, 0.3, seeded(n));
      expect(balls).toHaveLength(n);
      expect(minGap(balls)).toBeGreaterThanOrEqual(2 * r);
      for (const b of balls) {
        expect(b.x).toBeGreaterThanOrEqual(r);
        expect(b.x).toBeLessThanOrEqual(1 - r);
        expect(Math.hypot(b.vx, b.vy)).toBeCloseTo(0.3, 6);
      }
    }
  });
});

describe('step', () => {
  it('moves balls at the set speed, keeps them in the arena and never lets them overlap for long', () => {
    for (const n of [8, 14]) {
      const rng = seeded(n * 3);
      const r = radiusFor(n);
      let balls = placeBalls(n, 0.4, rng);
      let overlapFrames = 0;
      for (let f = 0; f < 60 * 12; f++) {
        balls = step(balls, 1 / 60, 0.4, rng);
        for (const b of balls) {
          expect(b.x).toBeGreaterThanOrEqual(r - 1e-9);
          expect(b.x).toBeLessThanOrEqual(1 - r + 1e-9);
          expect(b.y).toBeGreaterThanOrEqual(r - 1e-9);
          expect(b.y).toBeLessThanOrEqual(1 - r + 1e-9);
          expect(Math.hypot(b.vx, b.vy)).toBeCloseTo(0.4, 6);
        }
        // A ball pushed into a third one can overlap it a little for a frame; never by much.
        const gap = minGap(balls);
        expect(gap).toBeGreaterThan(2 * r * 0.8);
        if (gap < 2 * r - 1e-6) overlapFrames++;
      }
      expect(overlapFrames).toBeLessThan(60 * 12 * 0.05);
    }
  });
  it('covers the same distance whether a frame is long or cut short', () => {
    const balls: Ball[] = [{ x: 0.2, y: 0.5, vx: 0.3, vy: 0 }];
    // No turns: an rng that never fires a turn.
    const still = () => 0.99;
    const one = step(balls, 0.5, 0.3, still)[0];
    let many = balls;
    for (let i = 0; i < 25; i++) many = step(many, 0.02, 0.3, still);
    expect(one.x).toBeCloseTo(0.35, 6);
    expect(many[0].x).toBeCloseTo(0.35, 6);
  });
  it('bounces two balls heading at each other', () => {
    const r = radiusFor(2);
    const balls: Ball[] = [
      { x: 0.5 - r - 0.005, y: 0.5, vx: 0.3, vy: 0 },
      { x: 0.5 + r + 0.005, y: 0.5, vx: -0.3, vy: 0 },
    ];
    const out = step(balls, 0.1, 0.3, () => 0.99);
    expect(out[0].vx).toBeLessThan(0);
    expect(out[1].vx).toBeGreaterThan(0);
    expect(out[1].x - out[0].x).toBeGreaterThanOrEqual(2 * r - 1e-9);
  });
  it('never leaves a ball standing still after a hit', () => {
    const r = radiusFor(2);
    // A moves along x straight into B, which moves across: the swap would leave A with no speed.
    const balls: Ball[] = [
      { x: 0.5 - r - 0.002, y: 0.5, vx: 0.3, vy: 0 },
      { x: 0.5 + r + 0.002, y: 0.5, vx: 0, vy: 0.3 },
    ];
    for (const b of step(balls, 0.05, 0.3, () => 0.99)) expect(Math.hypot(b.vx, b.vy)).toBeCloseTo(0.3, 6);
  });
  it('refuses to place more balls than fit', () => {
    expect(() => placeBalls(200, 0.3, seeded(1))).toThrow(/Cannot place/);
  });
  it('bounces off the walls', () => {
    const r = radiusFor(1);
    const out = step([{ x: 1 - r - 0.001, y: 0.5, vx: 0.3, vy: 0 }], 0.05, 0.3, () => 0.99)[0];
    expect(out.vx).toBeLessThan(0);
    expect(out.x).toBeLessThanOrEqual(1 - r);
  });
});

describe('rounds', () => {
  const result = (targets: number, found: number): RoundResult => ({ targets, found, picks: [], targetIds: [], perfect: found === targets });
  it('adds a target after a perfect round and takes one after missing two, within limits', () => {
    expect(nextTargets(3, result(3, 3), 10, true)).toBe(4);
    expect(nextTargets(3, result(3, 2), 10, true)).toBe(3);
    expect(nextTargets(3, result(3, 1), 10, true)).toBe(2);
    expect(nextTargets(2, result(2, 0), 10, true)).toBe(2);
    expect(nextTargets(6, result(6, 6), 14, true)).toBe(6);
    expect(nextTargets(4, result(4, 4), 6, true)).toBe(4); // 6 balls: at most 4 targets
    expect(nextTargets(3, result(3, 3), 10, false)).toBe(3);
  });
  it('picks distinct targets in range', () => {
    const t = chooseTargets(10, 4, seeded(1));
    expect(new Set(t).size).toBe(4);
    expect(t.every((x) => x >= 0 && x < 10)).toBe(true);
  });
  it('scores picks, moves to new targets and ends after the last round', () => {
    const settings = normalizeSettings({ balls: 10, targets: 3, adaptive: true });
    let s = createGame(settings, seeded(2));
    const first = s.targetIds;
    let r = scoreRound(s, first, settings, seeded(3));
    expect(r.result).toMatchObject({ targets: 3, found: 3, perfect: true });
    expect(r.state.targets).toBe(4);
    expect(r.state.targetIds).toHaveLength(4);
    s = r.state;
    const wrong = Array.from({ length: 10 }, (_, i) => i).filter((i) => !s.targetIds.includes(i)).slice(0, 2);
    r = scoreRound(s, [s.targetIds[0], s.targetIds[1], ...wrong], settings, seeded(4));
    expect(r.result).toMatchObject({ targets: 4, found: 2, perfect: false });
    expect(r.state.targets).toBe(3);
    s = r.state;
    while (!r.done) {
      r = scoreRound(s, s.targetIds, settings, seeded(5));
      s = r.state;
    }
    expect(s.results).toHaveLength(ROUNDS);
  });
  it('summarizes found targets, perfect rounds and the weights the score uses', () => {
    expect(summarize([result(3, 3), result(4, 2), result(3, 3)])).toEqual({
      rounds: 3,
      perfect: 2,
      found: 8,
      totalTargets: 10,
      accuracy: 80,
      maxTargets: 4,
      meanTargets: 3.3,
      weightedFound: 9 + 8 + 9,
      weightedPerfect: 6,
    });
    expect(summarize([])).toMatchObject({ rounds: 0, accuracy: 0, meanTargets: 0 });
  });
});

describe('settings', () => {
  it('normalizes bad input and keeps targets below the ball count', () => {
    expect(normalizeSettings({ balls: 7, targets: 9, speed: 'warp', moveSec: 3, adaptive: 1 })).toEqual({ balls: 10, targets: 6, speed: 'normal', moveSec: 8, adaptive: true });
    expect(normalizeSettings({ balls: '6', targets: '6', speed: 'fast', moveSec: '12', adaptive: false })).toEqual({ balls: 6, targets: 4, speed: 'fast', moveSec: 12, adaptive: false });
    expect(normalizeSettings({ targets: 1 }).targets).toBe(2);
    expect(maxTargetsFor(6)).toBe(4);
    expect(maxTargetsFor(14)).toBe(6);
    expect(describeSettings(normalizeSettings({}))).toBe('3 of 10 · normal · 8 s · adaptive');
  });
});
