import { describe, expect, it } from 'vitest';
import {
  createGame,
  END_SCALE,
  HITS_PER_LEVEL,
  lifeMsFor,
  MAX_ALIVE,
  MAX_LEVEL,
  minDistanceFor,
  radiusAt,
  radiusFor,
  spawnEveryMsFor,
  start,
  summarize,
  tap,
  tick,
  type Target,
  type TargetTapState,
} from './engine';
import { ARENA_H, ARENA_W, describeSettings, normalizeSettings } from './settings';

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

const settings = normalizeSettings({});
const target = (o: Partial<Target> = {}): Target => ({ id: 1, x: 200, y: 150, r: 20, bornAt: 0, lifeMs: 1000, decoy: false, ...o });
const withTargets = (targets: Target[], o: Partial<TargetTapState> = {}): TargetTapState => ({ ...createGame(), targets, nextSpawnAt: Infinity, ...o });

describe('settings', () => {
  it('normalizes and describes', () => {
    expect(normalizeSettings(undefined)).toEqual({ size: 'large', decoys: false, durationSec: 30 });
    expect(normalizeSettings({ size: 'small', decoys: true, durationSec: 60 })).toEqual({ size: 'small', decoys: true, durationSec: 60 });
    expect(normalizeSettings({ size: 'huge', decoys: 'yes', durationSec: 45 })).toEqual({ size: 'large', decoys: false, durationSec: 30 });
    expect(describeSettings(normalizeSettings({ size: 'medium', decoys: true, durationSec: 60 }))).toBe('medium · decoys · 60 s');
  });
});

describe('levels', () => {
  it('make targets smaller, shorter-lived, quicker and farther apart, within floors', () => {
    for (let l = 1; l < MAX_LEVEL; l++) {
      expect(radiusFor(settings, l + 1)).toBeLessThanOrEqual(radiusFor(settings, l));
      expect(lifeMsFor(l + 1)).toBeLessThanOrEqual(lifeMsFor(l));
      expect(spawnEveryMsFor(l + 1)).toBeLessThanOrEqual(spawnEveryMsFor(l));
      expect(minDistanceFor(l + 1)).toBeGreaterThanOrEqual(minDistanceFor(l));
    }
    expect(radiusFor(settings, 1)).toBe(34);
    expect(radiusFor(normalizeSettings({ size: 'small' }), 1)).toBe(18);
    expect(radiusFor(settings, 100)).toBeCloseTo(34 * 0.45, 1);
    expect(lifeMsFor(100)).toBe(650);
    expect(spawnEveryMsFor(100)).toBe(380);
    expect(minDistanceFor(100)).toBe(200);
  });
});

describe('radiusAt', () => {
  it('shrinks linearly to a quarter of the size over the life', () => {
    const o = target();
    expect(radiusAt(o, 0)).toBe(20);
    expect(radiusAt(o, 500)).toBeCloseTo(20 * (1 - (1 - END_SCALE) / 2));
    expect(radiusAt(o, 1000)).toBeCloseTo(20 * END_SCALE);
    expect(radiusAt(o, 5000)).toBeCloseTo(20 * END_SCALE);
  });
});

describe('tick', () => {
  it('spawns the first target after the lead-in, inside the arena', () => {
    let s = start(createGame(), 1000);
    // Ticking every frame through the lead-in spawns nothing.
    for (let t = 1000; t < 1600; t += 16) {
      const r = tick(s, t, settings, seeded(1));
      expect(r.spawned).toHaveLength(0);
      s = r.state;
    }
    const r = tick(s, 1600, settings, seeded(1));
    expect(r.spawned).toHaveLength(1);
    s = r.state;
    const o = s.targets[0];
    expect(o.decoy).toBe(false);
    expect(o.x - o.r).toBeGreaterThanOrEqual(0);
    expect(o.x + o.r).toBeLessThanOrEqual(ARENA_W);
    expect(o.y - o.r).toBeGreaterThanOrEqual(0);
    expect(o.y + o.r).toBeLessThanOrEqual(ARENA_H);
  });
  it('brings the next target sooner once the board is cleared', () => {
    let s = start(createGame(), 0);
    s = tick(s, 600, settings, seeded(1)).state;
    const [o] = s.targets;
    s = tap(s, o.x, o.y, 700).state;
    expect(s.nextSpawnAt).toBe(600 + spawnEveryMsFor(1));
    const r = tick(s, 716, settings, seeded(1));
    expect(r.state.nextSpawnAt).toBe(716 + 250);
    expect(tick(r.state, 966, settings, seeded(1)).spawned).toHaveLength(1);
  });
  it('keeps at most 3 targets (2 overlap in time) that never overlap, and spaces new ones from the last', () => {
    const rng = seeded(4);
    let s = start(createGame(), 0);
    let maxAlive = 0;
    for (let t = 0; t < 20000; t += 16) {
      const before = s.lastSpawn;
      const r = tick(s, t, settings, rng);
      s = r.state;
      maxAlive = Math.max(maxAlive, s.targets.length);
      for (const n of r.spawned) {
        if (before) expect(Math.hypot(n.x - before.x, n.y - before.y)).toBeGreaterThanOrEqual(minDistanceFor(s.level) - 0.2);
        for (const o of s.targets) if (o.id !== n.id) expect(Math.hypot(o.x - n.x, o.y - n.y)).toBeGreaterThanOrEqual(o.r + n.r);
      }
    }
    expect(maxAlive).toBeGreaterThanOrEqual(2);
    expect(maxAlive).toBeLessThanOrEqual(MAX_ALIVE);
  });
  it('counts expired real targets and drops a level; decoys expire for free', () => {
    const s = withTargets([target({ id: 1 }), target({ id: 2, x: 50, decoy: true })], { level: 3, peakLevel: 3, streak: 2 });
    const r = tick(s, 1000, settings, seeded(1));
    expect(r.expired.map((x) => x.id)).toEqual([1, 2]);
    expect(r.state.expired).toBe(1);
    expect(r.state.level).toBe(2);
    expect(r.state.peakLevel).toBe(3);
    expect(r.state.streak).toBe(0);
    expect(r.levelChange).toBe(2);
    const decoyOnly = tick(withTargets([target({ decoy: true })], { level: 3 }), 1000, settings, seeded(1));
    expect(decoyOnly.state.expired).toBe(0);
    expect(decoyOnly.state.level).toBe(3);
  });
  it('never makes a decoy the first target or the only real one, and makes some when on', () => {
    const decoys = normalizeSettings({ decoys: true });
    const rng = seeded(9);
    let s = start(createGame(), 0);
    let made = 0;
    for (let t = 0; t < 60000; t += 16) {
      const r = tick(s, t, decoys, rng);
      for (const n of r.spawned) {
        if (n.decoy) {
          made++;
          expect(n.id).toBeGreaterThan(1);
          expect(r.state.targets.some((o) => !o.decoy)).toBe(true);
        }
      }
      s = r.state;
    }
    expect(made).toBeGreaterThan(5);
    let off = start(createGame(), 0);
    for (let t = 0; t < 20000; t += 16) {
      const r = tick(off, t, settings, rng);
      expect(r.spawned.every((n) => !n.decoy)).toBe(true);
      off = r.state;
    }
  });
});

describe('tap', () => {
  it('hits a target, records Fitts data and closeness, and removes it', () => {
    const s = withTargets([target({ x: 300, y: 150 })], { lastTap: { x: 100, y: 150 } });
    const r = tap(s, 305, 150, 0);
    expect(r.outcome.kind).toBe('hit');
    if (r.outcome.kind !== 'hit') return;
    expect(r.outcome.record).toEqual({ x: 305, y: 150, rtMs: 0, distance: 200, width: 40, closeness: 0.75, level: 1 });
    expect(r.state.targets).toHaveLength(0);
    expect(r.state.lastTap).toEqual({ x: 305, y: 150 });
  });
  it('uses the current, shrunken radius, plus touch slop', () => {
    const s = withTargets([target()]);
    // At t = 1000 the radius is 5: a tap 8 away misses with a mouse, hits with a finger.
    expect(tap(s, 208, 150, 999.9).outcome.kind).toBe('empty');
    expect(tap(s, 208, 150, 999.9, 6).outcome.kind).toBe('hit');
  });
  it('counts empty taps and decoy hits', () => {
    const s = withTargets([target({ decoy: true })]);
    const d = tap(s, 200, 150, 10);
    expect(d.outcome.kind).toBe('decoy');
    expect(d.state.decoyHits).toBe(1);
    expect(d.state.targets).toHaveLength(0);
    const e = tap(s, 10, 10, 10);
    expect(e.outcome.kind).toBe('empty');
    expect(e.state.emptyTaps).toBe(1);
  });
  it('picks the target whose center is closest, relative to its size, when two overlap', () => {
    const s = withTargets([target({ id: 1, x: 200 }), target({ id: 2, x: 215, decoy: true })]);
    const r = tap(s, 212, 150, 0);
    expect(r.outcome.kind).toBe('decoy');
  });
  it('raises the level every 4 hits in a row, up to the top', () => {
    let s = withTargets([]);
    for (let i = 0; i < HITS_PER_LEVEL; i++) {
      s = { ...s, targets: [target({ id: i + 1 })] };
      const r = tap(s, 200, 150, 0);
      expect(r.outcome.kind === 'hit' && r.outcome.levelChange).toBe(i === HITS_PER_LEVEL - 1 ? 2 : undefined);
      s = r.state;
    }
    expect(s.level).toBe(2);
    expect(s.streak).toBe(0);
    s = { ...s, level: MAX_LEVEL, streak: HITS_PER_LEVEL - 1, targets: [target()] };
    expect(tap(s, 200, 150, 0).state.level).toBe(MAX_LEVEL);
  });
});

describe('summarize', () => {
  it('reports accuracy, average hit time and center share', () => {
    let s = withTargets([target({ id: 1 }), target({ id: 2, x: 60, y: 60, bornAt: 0 })]);
    s = tap(s, 200, 150, 300).state; // dead center, 300 ms
    s = tap(s, 70, 60, 500).state; // 10 off, radius at 500 ms is 12.5 → closeness 0.2
    s = tap(s, 390, 290, 600).state; // empty
    expect(summarize(s)).toEqual({ hits: 2, decoyHits: 0, emptyTaps: 1, expired: 0, accuracy: 67, avgHitMs: 400, centerPct: 60, peakLevel: 1 });
    expect(summarize(createGame())).toMatchObject({ hits: 0, accuracy: 0, avgHitMs: 0, centerPct: 0 });
  });
});
