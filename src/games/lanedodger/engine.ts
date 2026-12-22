import { median } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { speedAt, type LaneDodgerSettings } from './settings';

/**
 * The track, in view units. The view is 300 × 420 and the runner stays at RUNNER_Y. A row of obstacles lives
 * at a track distance z; one that is d = z − s ahead of the runner (s = distance moved) is drawn at y = RUNNER_Y − d.
 */
export const VIEW_W = 300;
export const VIEW_H = 420;
export const RUNNER_Y = 350;
export const RUNNER_HALF_H = 14;
export const OBSTACLE_HALF_H = 12;
/** Runner and obstacle touch when their middles are closer than this along the track. */
export const HIT_REACH = RUNNER_HALF_H + OBSTACLE_HALF_H;
/** New rows appear just above the top of the view. */
export const SPAWN_AHEAD = RUNNER_Y + OBSTACLE_HALF_H + 6;
/** A row is dropped once it is off the bottom of the view. */
export const PASS_BEHIND = VIEW_H - RUNNER_Y + OBSTACLE_HALF_H + 4;
/** The track moves in fixed steps, so it plays the same at any frame rate. */
export const STEP_MS = 1000 / 120;
/** Distance between rows: random in this range, and never less than MIN_GAP_SEC at the current speed. */
export const GAP_MIN = 140;
export const GAP_MAX = 210;
export const MIN_GAP_SEC = 0.45;
/** Chance that a new row blocks the lane the runner is in, so standing still doesn't pay. */
export const AIM_CHANCE = 0.65;
/** After a hit the runner stumbles for this long: no distance counts and nothing else can hit. */
export const STUMBLE_MS = 1000;
/** Near miss: leaving a blocked lane with less than this to go before the obstacle would have hit … */
export const NEAR_MISS_MS = 350;
/** … after being in that lane at least this long, so hopping in and straight out doesn't count. */
export const NEAR_MISS_STAY_MS = 300;
/** Track units in one meter of distance. */
export const UNITS_PER_METER = 20;

export interface Row {
  id: number;
  z: number;
  /** One entry per lane: true = an obstacle stands there. */
  blocked: boolean[];
  /** Lane where the runner hit this row, if it did. */
  hitLane: number | null;
  /** Time to spare when the runner dodged this row at the last moment, if it did. */
  nearMs: number | null;
  /** True once the row is fully behind the runner. */
  passed: boolean;
}

export interface RunState {
  lanes: number;
  lane: number;
  /** When the runner came into its lane (played ms). */
  laneSinceMs: number;
  playedMs: number;
  /** Distance the track has moved. */
  s: number;
  /** Distance that counts: moved while not stumbling. */
  run: number;
  stumbleUntilMs: number;
  rows: Row[];
  nextRowZ: number;
  nextId: number;
  /** Rows fully passed. */
  rowsPassed: number;
  hits: number;
  nearMisses: number;
  nearMs: number[];
  switches: number;
  /** Rows passed without a hit in a row, now and at best. */
  clean: number;
  bestClean: number;
}

export type RunEvent =
  | { type: 'hit'; row: Row; lane: number; atMs: number; meters: number }
  | { type: 'near_miss'; row: Row; spareMs: number; meters: number };

export const metersOf = (units: number) => Math.floor(units / UNITS_PER_METER);

/**
 * Every lane that is open in `prev` must have an open lane at most one step away in `next`. So whichever
 * lane got the runner through one row, one switch (or none) is enough for the next.
 */
export function isReachable(prev: readonly boolean[], next: readonly boolean[]): boolean {
  return prev.every((b, i) => b || [i - 1, i, i + 1].some((j) => next[j] === false));
}

/** Blocked lanes of a new row: 1 to lanes − 1 of them, always reachable from the row before. */
export function makeRow(prev: readonly boolean[], runnerLane: number, rng: Rng = Math.random): boolean[] {
  const lanes = prev.length;
  const all = Array.from({ length: lanes }, (_, i) => i);
  const aimed = rng() < AIM_CHANCE;
  for (let tries = 0; tries < 60; tries++) {
    const count = 1 + randomInt(lanes - 1, rng);
    const picked = new Set(shuffle(all, rng).slice(0, count));
    if (aimed && !picked.has(runnerLane)) continue;
    const next = all.map((i) => picked.has(i));
    if (isReachable(prev, next)) return next;
  }
  // Always valid: one blocked lane leaves a neighbor open for every lane.
  return all.map((i) => i === runnerLane);
}

export function createGame(settings: LaneDodgerSettings): RunState {
  return {
    lanes: settings.lanes,
    lane: Math.floor(settings.lanes / 2),
    laneSinceMs: 0,
    playedMs: 0,
    s: 0,
    run: 0,
    stumbleUntilMs: 0,
    rows: [],
    // The first row comes into view about half a second in.
    nextRowZ: SPAWN_AHEAD + 80,
    nextId: 1,
    rowsPassed: 0,
    hits: 0,
    nearMisses: 0,
    nearMs: [],
    switches: 0,
    clean: 0,
    bestClean: 0,
  };
}

export const isStumbling = (state: RunState) => state.playedMs < state.stumbleUntilMs;

/** Marks a hit when the runner overlaps an obstacle and isn't already stumbling. */
function checkHit(st: RunState, events: RunEvent[]): void {
  if (isStumbling(st)) return;
  const i = st.rows.findIndex((r) => r.hitLane == null && r.blocked[st.lane] && Math.abs(r.z - st.s) < HIT_REACH);
  if (i < 0) return;
  const row: Row = { ...st.rows[i], hitLane: st.lane };
  st.rows = st.rows.map((r, j) => (j === i ? row : r));
  st.hits += 1;
  st.stumbleUntilMs = st.playedMs + STUMBLE_MS;
  events.push({ type: 'hit', row, lane: st.lane, atMs: Math.round(st.playedMs), meters: metersOf(st.run) });
}

/** Moves the track on by `dt` ms in fixed steps. Stops at the end of the run. */
export function advance(
  state: RunState,
  dt: number,
  settings: LaneDodgerSettings,
  opts: { capped?: boolean; rng?: Rng } = {},
): { state: RunState; events: RunEvent[] } {
  const rng = opts.rng ?? Math.random;
  const st: RunState = { ...state };
  const events: RunEvent[] = [];
  let left = Math.min(dt, settings.lengthSec * 1000 - st.playedMs);
  while (left > 1e-6) {
    const h = Math.min(STEP_MS, left);
    left -= h;
    const v = speedAt(settings, st.playedMs, opts.capped);
    const moved = (v * h) / 1000;
    if (!isStumbling(st)) st.run += moved;
    st.playedMs += h;
    st.s += moved;

    if (st.s + SPAWN_AHEAD >= st.nextRowZ) {
      const prev = st.rows[st.rows.length - 1]?.blocked ?? Array<boolean>(st.lanes).fill(false);
      // The very first row has no row before it: treat only the runner's own lane as open.
      const from = st.nextId === 1 ? prev.map((_, i) => i !== st.lane) : prev;
      const row: Row = { id: st.nextId, z: st.nextRowZ, blocked: makeRow(from, st.lane, rng), hitLane: null, nearMs: null, passed: false };
      st.rows = [...st.rows, row];
      st.nextId += 1;
      st.nextRowZ += Math.max(GAP_MIN + rng() * (GAP_MAX - GAP_MIN), v * MIN_GAP_SEC);
    }

    checkHit(st, events);

    if (st.rows.some((r) => !r.passed && st.s - r.z >= HIT_REACH)) {
      st.rows = st.rows.map((r) => {
        if (r.passed || st.s - r.z < HIT_REACH) return r;
        st.rowsPassed += 1;
        st.clean = r.hitLane == null ? st.clean + 1 : 0;
        st.bestClean = Math.max(st.bestClean, st.clean);
        // A last-moment dodge only counts once the row is behind and never touched the runner.
        if (r.nearMs != null && r.hitLane == null) {
          st.nearMisses += 1;
          st.nearMs = [...st.nearMs, r.nearMs];
          events.push({ type: 'near_miss', row: r, spareMs: r.nearMs, meters: metersOf(st.run) });
        }
        return { ...r, passed: true };
      });
    }
    if (st.rows.length && st.s - st.rows[0].z > PASS_BEHIND) st.rows = st.rows.filter((r) => st.s - r.z <= PASS_BEHIND);
  }
  return { state: st, events };
}

/** Moves the runner one lane left or right. At the edge nothing happens. */
export function switchLane(
  state: RunState,
  dir: -1 | 1,
  settings: LaneDodgerSettings,
  capped = false,
): { state: RunState; events: RunEvent[] } {
  const to = state.lane + dir;
  if (to < 0 || to >= state.lanes || isOver(state, settings)) return { state, events: [] };
  const st: RunState = { ...state };
  const events: RunEvent[] = [];
  const v = speedAt(settings, st.playedMs, capped);
  // The next obstacle in the lane being left, and how long until it would have hit.
  const next = st.rows.find((r) => !r.passed && r.z - st.s >= HIT_REACH);
  if (next && next.blocked[st.lane] && next.nearMs == null && !isStumbling(st) && st.playedMs - st.laneSinceMs >= NEAR_MISS_STAY_MS) {
    const spare = ((next.z - st.s - HIT_REACH) / v) * 1000;
    if (spare <= NEAR_MISS_MS) st.rows = st.rows.map((r) => (r === next ? { ...r, nearMs: Math.round(spare) } : r));
  }
  st.lane = to;
  st.laneSinceMs = st.playedMs;
  st.switches += 1;
  // Stepping sideways into an obstacle is a hit too.
  checkHit(st, events);
  return { state: st, events };
}

export function isOver(state: RunState, settings: LaneDodgerSettings): boolean {
  return state.playedMs >= settings.lengthSec * 1000 - 1e-6;
}

export interface RunSummary {
  meters: number;
  hits: number;
  nearMisses: number;
  /** Rows passed, and how many of them without a hit. */
  rows: number;
  dodged: number;
  dodgeRate: number;
  bestClean: number;
  switches: number;
  /** Median time to spare on near misses, ms (0 when none). */
  medianSpareMs: number;
}

export function summarize(state: RunState): RunSummary {
  // A row hit at the very end may not be behind the runner yet: it still counts as met.
  const rows = state.rowsPassed + state.rows.filter((r) => !r.passed && r.hitLane != null).length;
  const dodged = Math.max(0, rows - state.hits);
  return {
    meters: metersOf(state.run),
    hits: state.hits,
    nearMisses: state.nearMisses,
    rows,
    dodged,
    dodgeRate: rows ? Math.round((dodged / rows) * 100) : 0,
    bestClean: state.bestClean,
    switches: state.switches,
    medianSpareMs: Math.round(median(state.nearMs)),
  };
}
