import { mean } from '../../core/trials/stats';
import type { Rng } from '../../core/utils/random';
import { ARENA_H, ARENA_W, sizeOf, type TargetTapSettings } from './settings';

/*
 * Targets pop up one after another and shrink away. Hitting them raises the level: targets get
 * smaller, live shorter, come faster and appear farther from the last one. Letting one shrink away
 * lowers the level. Everything runs on a game-clock time `t` in ms, so pausing freezes it.
 */

export const MAX_LEVEL = 15;
/** Hits in a row (since the last level change) that raise the level. */
export const HITS_PER_LEVEL = 4;
/** Most targets (and decoys) on the board at once. */
export const MAX_ALIVE = 3;
/** Share of spawns that are decoys, when decoys are on. */
export const DECOY_SHARE = 0.25;
/** A target shrinks to this share of its size, then vanishes. */
export const END_SCALE = 0.25;
/** Delay before the first target. */
export const FIRST_SPAWN_MS = 600;
/** With nothing on the board, the next target comes this soon at most. */
export const EMPTY_BOARD_SPAWN_MS = 250;
/** Extra hit radius for touch, in arena units: fingers cover the target. */
export const TOUCH_SLOP = 6;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function radiusFor(settings: TargetTapSettings, level: number): number {
  return Math.round(sizeOf(settings.size).radius * Math.max(0.45, 0.96 ** (level - 1)) * 10) / 10;
}
export function lifeMsFor(level: number): number {
  return Math.round(Math.max(650, 1800 * 0.92 ** (level - 1)));
}
export function spawnEveryMsFor(level: number): number {
  return Math.round(Math.max(380, 950 * 0.93 ** (level - 1)));
}
/** Least distance from the last target's spot, arena units. */
export function minDistanceFor(level: number): number {
  return Math.min(200, 70 + 10 * (level - 1));
}

export interface Target {
  id: number;
  x: number;
  y: number;
  /** Starting radius. */
  r: number;
  bornAt: number;
  lifeMs: number;
  decoy: boolean;
}

export interface HitRecord {
  /** Where the tap landed. */
  x: number;
  y: number;
  /** Target appeared → hit, ms. */
  rtMs: number;
  /** Distance from the previous tap (or the arena center) to the target, arena units: Fitts' D. */
  distance: number;
  /** Target diameter at the moment of the hit: Fitts' W. */
  width: number;
  /** 1 at the dead center, 0 at the rim. */
  closeness: number;
  level: number;
}

export interface TargetTapState {
  level: number;
  peakLevel: number;
  /** Hits since the last level change. */
  streak: number;
  targets: Target[];
  nextId: number;
  nextSpawnAt: number;
  lastSpawn: { x: number; y: number } | null;
  lastTap: { x: number; y: number };
  hits: HitRecord[];
  decoyHits: number;
  emptyTaps: number;
  /** Real targets that shrank away untouched. */
  expired: number;
}

export function createGame(): TargetTapState {
  return {
    level: 1,
    peakLevel: 1,
    streak: 0,
    targets: [],
    nextId: 1,
    nextSpawnAt: Infinity,
    lastSpawn: null,
    lastTap: { x: ARENA_W / 2, y: ARENA_H / 2 },
    hits: [],
    decoyHits: 0,
    emptyTaps: 0,
    expired: 0,
  };
}

/** Starts the clock: the first target comes shortly after `t`. */
export function start(state: TargetTapState, t: number): TargetTapState {
  return { ...state, nextSpawnAt: t + FIRST_SPAWN_MS };
}

/** Current radius: shrinks linearly from r to END_SCALE × r over the target's life. */
export function radiusAt(target: Target, t: number): number {
  const p = clamp((t - target.bornAt) / target.lifeMs, 0, 1);
  return target.r * (1 - (1 - END_SCALE) * p);
}

export function isExpired(target: Target, t: number): boolean {
  return t >= target.bornAt + target.lifeMs;
}

/** A spot for a new target: inside the arena, clear of the others, far enough from the last one. */
export function pickSpot(state: TargetTapState, r: number, rng: Rng): { x: number; y: number } {
  const margin = r + 6;
  const minDist = minDistanceFor(state.level);
  let best = { x: ARENA_W / 2, y: ARENA_H / 2 };
  let bestScore = -Infinity;
  for (let i = 0; i < 40; i++) {
    const x = margin + rng() * (ARENA_W - 2 * margin);
    const y = margin + rng() * (ARENA_H - 2 * margin);
    const clearance = Math.min(Infinity, ...state.targets.map((o) => Math.hypot(o.x - x, o.y - y) - (o.r + r + 8)));
    const fromLast = state.lastSpawn ? Math.hypot(state.lastSpawn.x - x, state.lastSpawn.y - y) - minDist : 0;
    if (clearance >= 0 && fromLast >= 0) return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
    // Fall back to the least bad spot (rare: only when the arena is crowded).
    const score = Math.min(clearance, fromLast);
    if (score > bestScore) {
      bestScore = score;
      best = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
    }
  }
  return best;
}

function changeLevel(state: TargetTapState, delta: number): TargetTapState {
  const level = clamp(state.level + delta, 1, MAX_LEVEL);
  return { ...state, level, peakLevel: Math.max(state.peakLevel, level), streak: 0 };
}

export interface TickResult {
  state: TargetTapState;
  expired: Target[];
  spawned: Target[];
  /** New level, when it changed. */
  levelChange?: number;
}

/** Advances to time t: removes targets that shrank away and spawns new ones. */
export function tick(state: TargetTapState, t: number, settings: TargetTapSettings, rng: Rng = Math.random): TickResult {
  let s = state;
  const expired = s.targets.filter((x) => isExpired(x, t));
  let levelChange: number | undefined;
  if (expired.length) {
    s = { ...s, targets: s.targets.filter((x) => !isExpired(x, t)) };
    const missed = expired.filter((x) => !x.decoy).length;
    if (missed) {
      const before = s.level;
      s = changeLevel({ ...s, expired: s.expired + missed }, -1);
      if (s.level !== before) levelChange = s.level;
    }
  }
  // Nothing on the board (after the first target): don't keep the player waiting.
  if (s.targets.length === 0 && s.nextId > 1 && s.nextSpawnAt > t + EMPTY_BOARD_SPAWN_MS) {
    s = { ...s, nextSpawnAt: t + EMPTY_BOARD_SPAWN_MS };
  }
  const spawned: Target[] = [];
  if (t >= s.nextSpawnAt && s.targets.length < MAX_ALIVE) {
    const r = radiusFor(settings, s.level);
    const spot = pickSpot(s, r, rng);
    // Never a decoy first, or when it would leave the board without a real target.
    const hasReal = s.targets.some((x) => !x.decoy);
    const decoy = settings.decoys && s.nextId > 1 && hasReal && rng() < DECOY_SHARE;
    const target: Target = { id: s.nextId, ...spot, r, bornAt: t, lifeMs: lifeMsFor(s.level), decoy };
    spawned.push(target);
    s = { ...s, targets: [...s.targets, target], nextId: s.nextId + 1, lastSpawn: spot, nextSpawnAt: t + spawnEveryMsFor(s.level) };
  }
  return { state: s, expired, spawned, levelChange };
}

export type TapOutcome =
  | { kind: 'hit'; target: Target; record: HitRecord; levelChange?: number }
  | { kind: 'decoy'; target: Target }
  | { kind: 'empty' };

/** A tap at (x, y) at time t. `slop` widens every target a little (for touch). */
export function tap(state: TargetTapState, x: number, y: number, t: number, slop = 0): { state: TargetTapState; outcome: TapOutcome } {
  const live = state.targets.filter((o) => !isExpired(o, t));
  let picked: Target | undefined;
  let pickedRatio = Infinity;
  for (const o of live) {
    const d = Math.hypot(o.x - x, o.y - y);
    const r = radiusAt(o, t);
    // Closest to its own center wins when two overlap.
    if (d <= r + slop && d / r < pickedRatio) {
      picked = o;
      pickedRatio = d / r;
    }
  }
  const lastTap = { x, y };
  if (!picked) return { state: { ...state, lastTap, emptyTaps: state.emptyTaps + 1 }, outcome: { kind: 'empty' } };
  const targets = state.targets.filter((o) => o.id !== picked.id);
  if (picked.decoy) {
    return { state: { ...state, lastTap, targets, decoyHits: state.decoyHits + 1 }, outcome: { kind: 'decoy', target: picked } };
  }
  const r = radiusAt(picked, t);
  const record: HitRecord = {
    x: Math.round(x * 10) / 10,
    y: Math.round(y * 10) / 10,
    rtMs: Math.round(t - picked.bornAt),
    distance: Math.round(Math.hypot(picked.x - state.lastTap.x, picked.y - state.lastTap.y)),
    width: Math.round(2 * r * 10) / 10,
    closeness: Math.round(clamp(1 - pickedRatio, 0, 1) * 100) / 100,
    level: state.level,
  };
  let next: TargetTapState = { ...state, lastTap, targets, hits: [...state.hits, record], streak: state.streak + 1 };
  let levelChange: number | undefined;
  if (next.streak >= HITS_PER_LEVEL && next.level < MAX_LEVEL) {
    next = changeLevel(next, 1);
    levelChange = next.level;
  }
  return { state: next, outcome: { kind: 'hit', target: picked, record, levelChange } };
}

export interface TargetTapSummary {
  hits: number;
  decoyHits: number;
  emptyTaps: number;
  expired: number;
  /** Percent of taps that hit a target. */
  accuracy: number;
  /** Mean time from a target appearing to the hit, ms. */
  avgHitMs: number;
  /** Mean closeness to the center over all hits, percent. */
  centerPct: number;
  peakLevel: number;
}

export function summarize(state: TargetTapState): TargetTapSummary {
  const hits = state.hits.length;
  const taps = hits + state.decoyHits + state.emptyTaps;
  return {
    hits,
    decoyHits: state.decoyHits,
    emptyTaps: state.emptyTaps,
    expired: state.expired,
    accuracy: taps ? Math.round((hits / taps) * 100) : 0,
    avgHitMs: Math.round(mean(state.hits.map((h) => h.rtMs))),
    centerPct: Math.round(mean(state.hits.map((h) => h.closeness)) * 100),
    peakLevel: state.peakLevel,
  };
}
