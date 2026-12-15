import type { Rng } from '../../core/utils/random';
import { ARENA_H, ARENA_W, sizeOf, speedOf, type SteadyTraceSettings } from './settings';

/*
 * A ring wanders around the arena on smooth random curves. Every second or two it picks a new
 * random spot to head for, a random wobble on top and a new speed; its turn rate and speed ease
 * toward those, so the path bends smoothly, crosses the whole arena, never repeats and can't be
 * learned. Every STAGE_MS the ring speeds up, shrinks and changes course more often.
 *
 * The simulation runs in fixed steps of STEP_MS on the game clock, so it behaves the same at any
 * frame rate and Pause freezes it. Everything is measured in arena units (400 × 300).
 */

/** Simulation step, ms. */
export const STEP_MS = 1000 / 120;
/** The ring sits still in the middle this long before it moves, so you can get your pointer on it. Not scored. */
export const LEAD_MS = 1500;
/** A new stage every 10 s. */
export const STAGE_MS = 10_000;
/** Stages run 0 … MAX_STAGE (shown as 1 … MAX_STAGE + 1). */
export const MAX_STAGE = 5;
/** Speed rises by this factor per stage. */
export const STAGE_SPEEDUP = 1.1;
/** The ring shrinks by this factor per stage, down to RING_FLOOR of its size. */
export const STAGE_SHRINK = 0.94;
export const RING_FLOOR = 0.7;
/** With reduced motion on, the ring never goes faster than this (units/s). */
export const REDUCED_MOTION_MAX_SPEED = 45;
/** Speed of the arrow-key dot, units/s, at the slower settings; see dotSpeed. */
export const DOT_SPEED = 220;
/** The arrow-key dot is always at least this many times the ring's top cruise speed. */
export const DOT_SPEED_RATIO = 1.5;
/** Each full block of this length in one unbroken streak earns a bonus. */
export const STREAK_BLOCK_MS = 5000;
/** Distances further than this share of the radius count as this much (so leaving the board doesn't swamp the average). */
export const MAX_DISTANCE_RATIO = 2;
/** A point of the trail drawn at the end is kept every this many ms. */
export const TRAIL_EVERY_MS = 250;

const TURN_EASE_S = 0.35;
const SPEED_EASE_S = 0.6;
const RADIUS_EASE_S = 0.8;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** How the ring moves at a stage. */
export interface StageParams {
  /** Cruise speed, units/s. */
  speed: number;
  /** Target ring radius, units. */
  radius: number;
  /** Fastest turn the ring picks, radians/s. */
  maxTurn: number;
  /** How far the speed wanders either side of the cruise speed (0.2 = ±20%). */
  speedSpread: number;
  /** A new course is picked every [min, max] ms. */
  changeEveryMs: [number, number];
}

export function stageParams(settings: SteadyTraceSettings, stage: number, capped = false): StageParams {
  const s = clamp(stage, 0, MAX_STAGE);
  const cruise = speedOf(settings.speed).unitsPerSec * STAGE_SPEEDUP ** s;
  return {
    speed: capped ? Math.min(cruise, REDUCED_MOTION_MAX_SPEED) : cruise,
    radius: sizeOf(settings.size).radius * Math.max(RING_FLOOR, STAGE_SHRINK ** s),
    maxTurn: 0.9 + 0.3 * s,
    speedSpread: 0.15 + 0.05 * s,
    changeEveryMs: [Math.round(1400 - 150 * s), Math.round(2400 - 300 * s)],
  };
}

export interface Motion {
  x: number;
  y: number;
  /** Direction of travel, radians. */
  heading: number;
  /** Current speed, units/s. */
  speed: number;
  /** Current turn rate, radians/s. */
  turn: number;
  /** The spot it is heading for. */
  wx: number;
  wy: number;
  /** Extra turn on top of heading for the spot, radians/s: makes the curve less obvious. */
  wobble: number;
  targetSpeedFactor: number;
  /** Time until the next change of course, ms. */
  changeInMs: number;
}

export interface TrailPoint {
  x: number;
  y: number;
  inside: boolean;
}

export interface SteadyTraceState {
  /** Game-clock time since the start, ms (including the lead-in). */
  elapsedMs: number;
  /** Time not yet simulated (less than one step). */
  carryMs: number;
  stage: number;
  /** Current ring radius: it eases to the stage's size. */
  radius: number;
  motion: Motion;
  /** Scored time so far (after the lead-in), ms. */
  playedMs: number;
  insideMs: number;
  /** Current unbroken time inside, ms. */
  streakMs: number;
  longestStreakMs: number;
  /** Lengths of finished streaks of at least 1 s, ms. */
  streaks: number[];
  /** Full STREAK_BLOCK_MS blocks earned across all streaks. */
  streakBlocks: number;
  /** Sum of (distance ÷ radius) × ms, and the ms it covers. */
  distanceSum: number;
  trail: TrailPoint[];
  nextTrailAt: number;
}

export function createGame(settings: SteadyTraceSettings, rng: Rng = Math.random): SteadyTraceState {
  const p = stageParams(settings, 0);
  return {
    elapsedMs: 0,
    carryMs: 0,
    stage: 0,
    radius: p.radius,
    motion: {
      x: ARENA_W / 2,
      y: ARENA_H / 2,
      heading: rng() * Math.PI * 2,
      speed: 0,
      turn: 0,
      wx: ARENA_W / 2,
      wy: ARENA_H / 2,
      wobble: 0,
      targetSpeedFactor: 1,
      changeInMs: 0,
    },
    playedMs: 0,
    insideMs: 0,
    streakMs: 0,
    longestStreakMs: 0,
    streaks: [],
    streakBlocks: 0,
    distanceSum: 0,
    trail: [],
    nextTrailAt: 0,
  };
}

/** Within this distance of its spot, the ring picks a new one. */
const ARRIVE_UNITS = 30;

/**
 * Spreads a 0–1 random number toward the ends. Paths between random spots cross the middle a lot,
 * so spots nearer the edges even out where the ring spends its time.
 */
function outward(u: number): number {
  const v = u * 2 - 1;
  return 0.5 + 0.5 * Math.sign(v) * Math.sqrt(Math.abs(v));
}

/** Picks a new course: a spot to head for, a wobble (either way), a speed factor, and when to change again. */
function newCourse(m: Motion, p: StageParams, margin: number, rng: Rng): Motion {
  const wx = margin + outward(rng()) * (ARENA_W - 2 * margin);
  const wy = margin + outward(rng()) * (ARENA_H - 2 * margin);
  // Lean toward gentle wobbles: squaring the random part keeps most mild, with the odd sharp one.
  const u = rng() * 2 - 1;
  const wobble = Math.sign(u) * u * u * p.maxTurn * 0.6;
  const targetSpeedFactor = 1 + (rng() * 2 - 1) * p.speedSpread;
  const [lo, hi] = p.changeEveryMs;
  return { ...m, wx, wy, wobble, targetSpeedFactor, changeInMs: lo + rng() * (hi - lo) };
}

/** One simulation step of the ring's motion. */
export function stepMotion(m: Motion, radius: number, p: StageParams, capped: boolean, rng: Rng, dtMs = STEP_MS): Motion {
  const margin = radius + 6;
  let next = m;
  if (next.changeInMs <= 0 || Math.hypot(next.wx - next.x, next.wy - next.y) < ARRIVE_UNITS) next = newCourse(next, p, margin, rng);
  const dt = dtMs / 1000;
  const toSpot = wrapAngle(Math.atan2(next.wy - next.y, next.wx - next.x) - next.heading);
  const targetTurn = clamp(toSpot * 2 + next.wobble, -p.maxTurn, p.maxTurn);
  const turn = next.turn + (targetTurn - next.turn) * Math.min(1, dt / TURN_EASE_S);
  let targetSpeed = p.speed * next.targetSpeedFactor;
  if (capped) targetSpeed = Math.min(targetSpeed, REDUCED_MOTION_MAX_SPEED);
  const speed = next.speed + (targetSpeed - next.speed) * Math.min(1, dt / SPEED_EASE_S);

  // Near a wall, steer back toward the middle (a safety net: the spots are all inside).
  const look = 20 + speed * 0.35;
  const ax = next.x + Math.cos(next.heading) * look;
  const ay = next.y + Math.sin(next.heading) * look;
  let steer = 0;
  if (ax < margin || ax > ARENA_W - margin || ay < margin || ay > ARENA_H - margin) {
    const toCenter = Math.atan2(ARENA_H / 2 - next.y, ARENA_W / 2 - next.x);
    steer = clamp(wrapAngle(toCenter - next.heading), -1, 1) * 3.2;
  }
  const heading = wrapAngle(next.heading + (turn + steer) * dt);
  const x = clamp(next.x + Math.cos(heading) * speed * dt, radius, ARENA_W - radius);
  const y = clamp(next.y + Math.sin(heading) * speed * dt, radius, ARENA_H - radius);
  return { ...next, x, y, heading, speed, turn, changeInMs: next.changeInMs - dtMs };
}

export interface AdvanceOptions {
  /** Reduced motion: cap the ring's speed. */
  capped?: boolean;
}

export type TraceEvent = { type: 'stage'; stage: number } | { type: 'streak'; ms: number };

/** Distance from the ring's center as a share of its radius (1 = on the rim), capped at MAX_DISTANCE_RATIO; null pointer = off the board. */
export function distanceRatio(state: Pick<SteadyTraceState, 'motion' | 'radius'>, cursor: { x: number; y: number } | null): number {
  if (!cursor) return MAX_DISTANCE_RATIO;
  return Math.min(MAX_DISTANCE_RATIO, Math.hypot(cursor.x - state.motion.x, cursor.y - state.motion.y) / state.radius);
}

function endStreak(s: SteadyTraceState, events: TraceEvent[]): SteadyTraceState {
  if (s.streakMs <= 0) return s;
  const ms = Math.round(s.streakMs);
  const keep = ms >= 1000;
  if (keep) events.push({ type: 'streak', ms });
  return {
    ...s,
    streakMs: 0,
    streaks: keep ? [...s.streaks, ms] : s.streaks,
    streakBlocks: s.streakBlocks + Math.floor(s.streakMs / STREAK_BLOCK_MS),
  };
}

/** True once the round's time has been played. */
export function isOver(state: Pick<SteadyTraceState, 'playedMs'>, settings: SteadyTraceSettings): boolean {
  return state.playedMs >= settings.durationSec * 1000 - 1e-6;
}

/**
 * Advances the game by dtMs of game-clock time with the pointer (or dot) at `cursor` (null: not on
 * the board). Returns the new state and anything worth logging.
 */
export function advance(
  state: SteadyTraceState,
  dtMs: number,
  cursor: { x: number; y: number } | null,
  settings: SteadyTraceSettings,
  options: AdvanceOptions = {},
  rng: Rng = Math.random,
): { state: SteadyTraceState; events: TraceEvent[] } {
  const events: TraceEvent[] = [];
  const capped = !!options.capped;
  const roundMs = settings.durationSec * 1000;
  let s: SteadyTraceState = { ...state, carryMs: state.carryMs + Math.max(0, dtMs) };
  // The small slack keeps float error in the carry from dropping a step that lands right on a boundary.
  // Stepping stops when the round's time is used up, even mid-frame.
  while (s.carryMs >= STEP_MS - 1e-6 && s.playedMs < roundMs - 1e-6) {
    s = { ...s, carryMs: s.carryMs - STEP_MS, elapsedMs: s.elapsedMs + STEP_MS };
    if (s.elapsedMs <= LEAD_MS) continue;
    // From the time played before this step, so the last step of a round never starts a new stage.
    const stage = Math.min(MAX_STAGE, Math.floor(s.playedMs / STAGE_MS));
    if (stage !== s.stage) {
      s = { ...s, stage };
      events.push({ type: 'stage', stage });
    }
    const p = stageParams(settings, s.stage, capped);
    const radius = s.radius + (p.radius - s.radius) * Math.min(1, STEP_MS / 1000 / RADIUS_EASE_S);
    s = { ...s, radius, motion: stepMotion(s.motion, radius, p, capped, rng) };

    const d = distanceRatio(s, cursor);
    const inside = cursor != null && d <= 1;
    s = { ...s, playedMs: s.playedMs + STEP_MS, distanceSum: s.distanceSum + d * STEP_MS };
    if (inside) {
      const streakMs = s.streakMs + STEP_MS;
      s = { ...s, insideMs: s.insideMs + STEP_MS, streakMs, longestStreakMs: Math.max(s.longestStreakMs, streakMs) };
    } else {
      s = endStreak(s, events);
    }
    if (s.playedMs >= s.nextTrailAt && cursor) {
      s = {
        ...s,
        trail: [...s.trail, { x: Math.round(cursor.x), y: Math.round(cursor.y), inside }],
        nextTrailAt: s.playedMs + TRAIL_EVERY_MS,
      };
    }
  }
  return { state: s, events };
}

/** True while the ring is waiting in the middle before it moves. */
export function inLead(state: Pick<SteadyTraceState, 'elapsedMs'>): boolean {
  return state.elapsedMs < LEAD_MS;
}

/** Ends the round: closes the streak in progress so it counts. */
export function finishRound(state: SteadyTraceState): { state: SteadyTraceState; events: TraceEvent[] } {
  const events: TraceEvent[] = [];
  return { state: endStreak(state, events), events };
}

/** Speed of the arrow-key dot for these settings, units/s: DOT_SPEED, or more at the faster speeds so it always outruns the ring. */
export function dotSpeed(settings: SteadyTraceSettings): number {
  return Math.max(DOT_SPEED, Math.ceil(stageParams(settings, MAX_STAGE).speed * DOT_SPEED_RATIO));
}

/** Moves the arrow-key dot by its direction (-1, 0 or 1 on each axis) for dtMs at `speed` units/s, inside the arena. */
export function moveDot(dot: { x: number; y: number }, dx: number, dy: number, dtMs: number, speed = DOT_SPEED): { x: number; y: number } {
  const len = Math.hypot(dx, dy);
  if (!len) return dot;
  const step = (speed * dtMs) / 1000 / len;
  return { x: clamp(dot.x + dx * step, 0, ARENA_W), y: clamp(dot.y + dy * step, 0, ARENA_H) };
}

export interface SteadyTraceSummary {
  /** Seconds inside the ring, one decimal. */
  onTargetSec: number;
  /** Share of the scored time inside the ring, percent. */
  onTargetPct: number;
  longestStreakSec: number;
  streakBlocks: number;
  /** Mean distance from the ring's center, percent of its radius (100 = on the rim). */
  avgDistancePct: number;
  /** Highest stage reached, 1-based. */
  stage: number;
}

export function summarize(state: SteadyTraceState): SteadyTraceSummary {
  const played = state.playedMs;
  return {
    onTargetSec: Math.round(state.insideMs / 100) / 10,
    onTargetPct: played ? Math.round((state.insideMs / played) * 100) : 0,
    longestStreakSec: Math.round(state.longestStreakMs / 100) / 10,
    streakBlocks: state.streakBlocks,
    avgDistancePct: played ? Math.round((state.distanceSum / played) * 100) : 0,
    stage: state.stage + 1,
  };
}
