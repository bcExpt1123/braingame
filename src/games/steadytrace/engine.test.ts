import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  advance,
  createGame,
  distanceRatio,
  DOT_SPEED,
  dotSpeed,
  finishRound,
  inLead,
  isOver,
  LEAD_MS,
  MAX_DISTANCE_RATIO,
  MAX_STAGE,
  moveDot,
  REDUCED_MOTION_MAX_SPEED,
  RING_FLOOR,
  STAGE_MS,
  stageParams,
  STEP_MS,
  STREAK_BLOCK_MS,
  summarize,
  type SteadyTraceState,
} from './engine';
import { ARENA_H, ARENA_W, describeSettings, normalizeSettings } from './settings';

const settings = normalizeSettings({});

/** Runs the game for `ms` in 16 ms frames; `cursor` picks the pointer each frame from the state. */
function run(state: SteadyTraceState, ms: number, cursor: (s: SteadyTraceState) => { x: number; y: number } | null, opts = {}, seed = 1) {
  const rng = seededRng(seed);
  let s = state;
  const events = [];
  for (let t = 0; t < ms; t += 16) {
    const r = advance(s, 16, cursor(s), settings, opts, rng);
    s = r.state;
    events.push(...r.events);
  }
  return { state: s, events };
}

const onRing = (s: SteadyTraceState) => ({ x: s.motion.x, y: s.motion.y });

describe('settings', () => {
  it('normalizes and describes', () => {
    expect(normalizeSettings(undefined)).toEqual({ size: 'large', speed: 'medium', durationSec: 60, control: 'pointer' });
    expect(normalizeSettings({ size: 'small', speed: 'fast', durationSec: 90, control: 'keys' })).toEqual({ size: 'small', speed: 'fast', durationSec: 90, control: 'keys' });
    expect(normalizeSettings({ size: 'tiny', speed: 9, durationSec: 45, control: 'mind' })).toEqual(settings);
    expect(describeSettings(normalizeSettings({ size: 'small', speed: 'slow', durationSec: 30, control: 'keys' }))).toBe('small ring · slow · 30 s · arrow keys');
    expect(normalizeSettings({ size: 'smallest', speed: 'fastest' })).toMatchObject({ size: 'smallest', speed: 'fastest' });
    expect(describeSettings(normalizeSettings({ size: 'smaller', speed: 'faster' }))).toBe('smaller ring · faster · 60 s');
  });
});

describe('stages', () => {
  it('speed up, shrink the ring and change course more often, within limits', () => {
    for (let st = 0; st < MAX_STAGE; st++) {
      const a = stageParams(settings, st);
      const b = stageParams(settings, st + 1);
      expect(b.speed).toBeGreaterThan(a.speed);
      expect(b.radius).toBeLessThanOrEqual(a.radius);
      expect(b.maxTurn).toBeGreaterThan(a.maxTurn);
      expect(b.changeEveryMs[1]).toBeLessThan(a.changeEveryMs[1]);
      expect(b.changeEveryMs[0]).toBeGreaterThan(0);
    }
    expect(stageParams(settings, 0).radius).toBe(44);
    expect(stageParams(settings, 99)).toEqual(stageParams(settings, MAX_STAGE));
    expect(stageParams(settings, MAX_STAGE).radius).toBeGreaterThanOrEqual(44 * RING_FLOOR);
  });
  it('cap the speed with reduced motion', () => {
    for (const speed of ['fast', 'fastest'] as const) {
      for (let st = 0; st <= MAX_STAGE; st++) expect(stageParams(normalizeSettings({ speed }), st, true).speed).toBeLessThanOrEqual(REDUCED_MOTION_MAX_SPEED);
    }
  });
});

describe('advance', () => {
  it('holds the ring still and unscored through the lead-in', () => {
    const s0 = createGame(settings, seededRng(3));
    const { state } = run(s0, LEAD_MS - 50, onRing);
    expect(inLead(state)).toBe(true);
    expect(state.motion.x).toBe(ARENA_W / 2);
    expect(state.motion.y).toBe(ARENA_H / 2);
    expect(state.playedMs).toBe(0);
    expect(state.insideMs).toBe(0);
  });

  it('runs in fixed steps, so frame rate does not change the path', () => {
    const a = createGame(settings, seededRng(7));
    // 480 steps: one big frame, or 240 frames of two steps each.
    const fast = advance(a, 480 * STEP_MS, null, settings, {}, seededRng(9)).state;
    let slow = a;
    const rng = seededRng(9);
    for (let i = 0; i < 240; i++) slow = advance(slow, 2 * STEP_MS, null, settings, {}, rng).state;
    expect(Math.round(slow.elapsedMs / STEP_MS)).toBe(480);
    expect(Math.round(fast.elapsedMs / STEP_MS)).toBe(480);
    expect(slow.motion.x).toBeCloseTo(fast.motion.x, 6);
    expect(slow.motion.y).toBeCloseTo(fast.motion.y, 6);
  });

  it('keeps the ring inside the arena and moving smoothly for a whole round at every speed', () => {
    for (const speed of ['slow', 'medium', 'fast', 'faster', 'fastest'] as const) {
      for (const size of ['large', 'small', 'smallest'] as const) {
        const cfg = normalizeSettings({ speed, size });
        const rng = seededRng(11);
        let s = createGame(cfg, rng);
        let prev = s.motion;
        for (let t = 0; t < LEAD_MS + 90_000; t += 16) {
          s = advance(s, 16, null, cfg, {}, rng).state;
          const m = s.motion;
          expect(m.x).toBeGreaterThanOrEqual(s.radius - 1e-9);
          expect(m.x).toBeLessThanOrEqual(ARENA_W - s.radius + 1e-9);
          expect(m.y).toBeGreaterThanOrEqual(s.radius - 1e-9);
          expect(m.y).toBeLessThanOrEqual(ARENA_H - s.radius + 1e-9);
          // No jumps: one frame never moves it more than its top speed allows (with room for the speed spread).
          expect(Math.hypot(m.x - prev.x, m.y - prev.y)).toBeLessThan((stageParams(cfg, MAX_STAGE).speed * 1.5 * 16) / 1000 + 1e-6);
          prev = m;
        }
      }
    }
  });

  it('wanders: two seeds give different paths, and the ring visits much of the arena', () => {
    const a = run(createGame(settings, seededRng(1)), 20_000, () => null, {}, 1).state.motion;
    const b = run(createGame(settings, seededRng(2)), 20_000, () => null, {}, 2).state.motion;
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(1);
    for (const seed of [5, 6, 7]) {
      const rng = seededRng(seed);
      let s = createGame(settings, rng);
      const cells = new Set<string>();
      let middle = 0;
      let steps = 0;
      for (let t = 0; t < 60_000; t += 16) {
        s = advance(s, 16, null, settings, {}, rng).state;
        const { x, y } = s.motion;
        cells.add(`${Math.floor(x / 50)},${Math.floor(y / 50)}`);
        if (Math.abs(x - ARENA_W / 2) < ARENA_W / 4 && Math.abs(y - ARENA_H / 2) < ARENA_H / 4) middle++;
        steps++;
        expect(s.motion.wx).toBeGreaterThan(0);
      }
      // 8 × 6 cells of 50 units, the outer ones only partly reachable for the ring's center: it reaches most in a minute.
      expect(cells.size).toBeGreaterThanOrEqual(24);
      for (const side of [[0, 1], [7, 1], [1, 0], [1, 5]] as const) {
        const reached = [...cells].some((c) => {
          const [cx, cy] = c.split(',').map(Number);
          return side[0] === 0 ? cx <= 1 : side[0] === 7 ? cx >= 6 : side[1] === 0 ? cy <= 1 : cy >= 4;
        });
        expect(reached).toBe(true);
      }
      // It crosses the middle as well as the edges: it doesn't just circle the walls.
      expect(middle / steps).toBeGreaterThan(0.25);
      expect(middle / steps).toBeLessThan(0.85);
    }
  });

  it('raises the stage every 10 s up to the top', () => {
    const long = normalizeSettings({ durationSec: 90 });
    const rng = seededRng(4);
    let state = createGame(long, rng);
    const events = [];
    for (let t = 0; t < LEAD_MS + STAGE_MS * 7; t += 16) {
      const r = advance(state, 16, null, long, {}, rng);
      state = r.state;
      events.push(...r.events);
    }
    expect(events.filter((e) => e.type === 'stage').map((e) => (e.type === 'stage' ? e.stage : -1))).toEqual([1, 2, 3, 4, 5]);
    expect(state.stage).toBe(MAX_STAGE);
    expect(state.radius).toBeCloseTo(stageParams(long, MAX_STAGE).radius, 1);
  });

  it('does not start a new stage on the last step of a round', () => {
    // A 30 s round: play stops once 30 s have been scored; that step must not bump the stage to 4.
    const rng = seededRng(4);
    let s = createGame(settings, rng);
    const stages: number[] = [];
    const cfg = normalizeSettings({ durationSec: 30 });
    while (!isOver(s, cfg)) {
      // Long frames (two or three steps each) so a frame straddles the end.
      const r = advance(s, 23, null, cfg, {}, rng);
      s = r.state;
      for (const e of r.events) if (e.type === 'stage') stages.push(e.stage);
    }
    expect(stages).toEqual([1, 2]);
    expect(s.playedMs).toBeCloseTo(30_000, 3);
    // Advancing a finished round does nothing.
    expect(advance(s, 500, null, cfg, {}, rng).state.playedMs).toBe(s.playedMs);
  });

  it('never goes faster than the cap with reduced motion', () => {
    const cfg = normalizeSettings({ speed: 'fast' });
    const rng = seededRng(8);
    let s = createGame(cfg, rng);
    for (let t = 0; t < LEAD_MS + 70_000; t += 16) {
      s = advance(s, 16, null, cfg, { capped: true }, rng).state;
      expect(s.motion.speed).toBeLessThanOrEqual(REDUCED_MOTION_MAX_SPEED + 1e-9);
    }
  });

  it('counts time inside, streaks and the distance from center', () => {
    // Dead center the whole time: 100% on target, distance 0, one long streak.
    const center = run(createGame(settings, seededRng(1)), LEAD_MS + 12_000, onRing);
    let done = finishRound(center.state);
    let sum = summarize(done.state);
    expect(sum.onTargetPct).toBe(100);
    expect(sum.avgDistancePct).toBeLessThanOrEqual(5);
    expect(sum.longestStreakSec).toBeGreaterThanOrEqual(11.9);
    expect(sum.streakBlocks).toBe(2);
    expect(done.events).toEqual([{ type: 'streak', ms: expect.any(Number) }]);

    // Off the board the whole time: 0% and the capped distance.
    const away = finishRound(run(createGame(settings, seededRng(1)), LEAD_MS + 5000, () => null).state);
    sum = summarize(away.state);
    expect(sum.onTargetPct).toBe(0);
    expect(sum.avgDistancePct).toBe(MAX_DISTANCE_RATIO * 100);
    expect(sum.streakBlocks).toBe(0);

    // Inside for 4 s, out, inside for 6 s: two streaks, only the second earns a block.
    let n = 0;
    const flicker = run(createGame(settings, seededRng(1)), LEAD_MS + 10_500, (s) => {
      n++;
      return s.playedMs > 4000 && s.playedMs < 4400 ? null : onRing(s);
    });
    done = finishRound(flicker.state);
    expect(n).toBeGreaterThan(0);
    expect(done.state.streaks).toHaveLength(2);
    expect(done.state.streaks[0]).toBeGreaterThanOrEqual(3900);
    expect(done.state.streaks[0]).toBeLessThan(STREAK_BLOCK_MS);
    expect(done.state.streakBlocks).toBe(1);
    expect(summarize(done.state).onTargetPct).toBeGreaterThan(90);
  });

  it('counts the rim as inside and just past it as outside', () => {
    const s = createGame(settings);
    expect(distanceRatio(s, { x: s.motion.x + s.radius, y: s.motion.y })).toBe(1);
    expect(distanceRatio(s, { x: s.motion.x + s.radius * 1.01, y: s.motion.y })).toBeGreaterThan(1);
    expect(distanceRatio(s, { x: 0, y: 0 })).toBe(MAX_DISTANCE_RATIO);
    expect(distanceRatio(s, null)).toBe(MAX_DISTANCE_RATIO);
  });

  it('samples the trail for the end-of-round picture', () => {
    const { state } = run(createGame(settings, seededRng(1)), LEAD_MS + 5000, onRing);
    expect(state.trail.length).toBeGreaterThanOrEqual(19);
    expect(state.trail.length).toBeLessThanOrEqual(21);
    expect(state.trail.every((p) => p.inside)).toBe(true);
  });
});

describe('moveDot', () => {
  it('moves at the dot speed, diagonals no faster, and stays in the arena', () => {
    expect(moveDot({ x: 100, y: 100 }, 1, 0, 1000)).toEqual({ x: 100 + DOT_SPEED, y: 100 });
    const d = moveDot({ x: 200, y: 150 }, 1, 1, 100);
    expect(Math.hypot(d.x - 200, d.y - 150)).toBeCloseTo(DOT_SPEED / 10);
    expect(moveDot({ x: 5, y: 5 }, -1, -1, 1000)).toEqual({ x: 0, y: 0 });
    expect(moveDot({ x: 5, y: 5 }, 0, 0, 1000)).toEqual({ x: 5, y: 5 });
  });
  it('is faster than the ring ever goes, at every speed', () => {
    expect(DOT_SPEED).toBeGreaterThan(stageParams(normalizeSettings({ speed: 'fast' }), MAX_STAGE).speed * 1.4);
    for (const speed of ['slow', 'medium', 'fast', 'faster', 'fastest'] as const) {
      const cfg = normalizeSettings({ speed });
      expect(dotSpeed(cfg)).toBeGreaterThanOrEqual(DOT_SPEED);
      expect(dotSpeed(cfg)).toBeGreaterThan(stageParams(cfg, MAX_STAGE).speed * 1.4);
    }
    expect(dotSpeed(normalizeSettings({ speed: 'fast' }))).toBe(DOT_SPEED);
    expect(moveDot({ x: 0, y: 100 }, 1, 0, 1000, 300)).toEqual({ x: 300, y: 100 });
  });
});
