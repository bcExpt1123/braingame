import { round } from '../../core/trials/stats';
import { pickUnique, type Rng } from '../../core/utils/random';
import { maxTargetsFor, MIN_TARGETS, ROUNDS, type BallTrackSettings } from './settings';

/** A ball in the arena: the arena is the unit square, positions are ball centres. */
export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** Ball radius in arena units: a little smaller when the arena is crowded. */
export function radiusFor(count: number): number {
  return count >= 12 ? 0.048 : 0.055;
}

/** Each ball turns a little this often on average, so paths can't be predicted from a straight line. */
export const TURN_EVERY_SEC = 1.2;
/** Largest turn, radians. */
export const MAX_TURN = 0.9;

const TAU = Math.PI * 2;

/** `count` balls at random, never touching each other or the walls, heading in random directions at `speed`. */
export function placeBalls(count: number, speed: number, rng: Rng = Math.random): Ball[] {
  const r = radiusFor(count);
  const balls: Ball[] = [];
  for (let tries = 0; balls.length < count; tries++) {
    // Far more room than needed: 14 balls fill under 11% of the arena. Past 5000 tries the extra
    // gap is dropped; past 50000 the balls can't fit at all.
    if (tries > 50000) throw new Error(`Cannot place ${count} balls of radius ${r} in the arena`);
    const gap = tries < 5000 ? r * 0.6 : 0;
    const x = r + rng() * (1 - 2 * r);
    const y = r + rng() * (1 - 2 * r);
    if (balls.some((b) => Math.hypot(b.x - x, b.y - y) < 2 * r + gap)) continue;
    const a = rng() * TAU;
    balls.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed });
  }
  return balls;
}

/**
 * Moves every ball on by `dtSec`: random small turns, then bounces off the walls and off each other
 * (equal masses, so two balls swap their speeds along the line between them). Speeds stay the same.
 * Long frames are cut into short steps so fast balls can't pass through each other.
 */
export function step(balls: readonly Ball[], dtSec: number, speed: number, rng: Rng = Math.random): Ball[] {
  const r = radiusFor(balls.length);
  let out = balls.map((b) => ({ ...b }));
  const sub = Math.max(1, Math.ceil(dtSec / 0.02));
  const dt = dtSec / sub;
  for (let k = 0; k < sub; k++) {
    for (const b of out) {
      if (rng() < dt / TURN_EVERY_SEC) {
        const a = Math.atan2(b.vy, b.vx) + (rng() * 2 - 1) * MAX_TURN;
        b.vx = Math.cos(a) * speed;
        b.vy = Math.sin(a) * speed;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < r) {
        b.x = r;
        b.vx = Math.abs(b.vx);
      } else if (b.x > 1 - r) {
        b.x = 1 - r;
        b.vx = -Math.abs(b.vx);
      }
      if (b.y < r) {
        b.y = r;
        b.vy = Math.abs(b.vy);
      } else if (b.y > 1 - r) {
        b.y = 1 - r;
        b.vy = -Math.abs(b.vy);
      }
    }
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const a = out[i];
        const b = out[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d >= 2 * r || d === 0) continue;
        const nx = dx / d;
        const ny = dy / d;
        // Push apart so they no longer overlap.
        const push = (2 * r - d) / 2;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        // Only bounce when moving towards each other: swap the speed along the line between them.
        const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (rel > 0) {
          a.vx -= rel * nx;
          a.vy -= rel * ny;
          b.vx += rel * nx;
          b.vy += rel * ny;
        }
      }
    }
    out = out.map((b) => {
      // Keep everyone inside after the push, and at the set speed (swaps change it).
      const x = Math.min(1 - r, Math.max(r, b.x));
      const y = Math.min(1 - r, Math.max(r, b.y));
      const v = Math.hypot(b.vx, b.vy);
      if (v < 1e-9) {
        // A head-on hit into a ball moving across can leave a ball with no speed at all: send it off in a random direction.
        const a = rng() * TAU;
        return { x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed };
      }
      return { x, y, vx: (b.vx / v) * speed, vy: (b.vy / v) * speed };
    });
  }
  return out;
}

export interface RoundResult {
  targets: number;
  /** Targets the player picked. */
  found: number;
  /** Ball ids picked, in order. */
  picks: number[];
  /** Ball ids that were targets. */
  targetIds: number[];
  perfect: boolean;
}

export interface BallTrackState {
  /** Targets in the round being played. */
  targets: number;
  targetIds: number[];
  results: RoundResult[];
}

/** Targets after a round: one more after a perfect round, one fewer after missing two or more (adaptive only). */
export function nextTargets(current: number, result: RoundResult, balls: number, adaptive: boolean): number {
  if (!adaptive) return current;
  if (result.perfect) return Math.min(maxTargetsFor(balls), current + 1);
  if (result.targets - result.found >= 2) return Math.max(MIN_TARGETS, current - 1);
  return current;
}

export function chooseTargets(balls: number, targets: number, rng: Rng = Math.random): number[] {
  return pickUnique(
    Array.from({ length: balls }, (_, i) => i),
    targets,
    rng,
  ).sort((a, b) => a - b);
}

export function createGame(settings: BallTrackSettings, rng: Rng = Math.random): BallTrackState {
  return { targets: settings.targets, targetIds: chooseTargets(settings.balls, settings.targets, rng), results: [] };
}

/** Checks the picks for the round and sets up the next one (if any). */
export function scoreRound(state: BallTrackState, picks: readonly number[], settings: BallTrackSettings, rng: Rng = Math.random): { state: BallTrackState; result: RoundResult; done: boolean } {
  const found = picks.filter((id) => state.targetIds.includes(id)).length;
  const result: RoundResult = { targets: state.targets, found, picks: [...picks], targetIds: state.targetIds, perfect: found === state.targets };
  const results = [...state.results, result];
  const done = results.length >= ROUNDS;
  const targets = nextTargets(state.targets, result, settings.balls, settings.adaptive);
  return { state: { targets, targetIds: done ? state.targetIds : chooseTargets(settings.balls, targets, rng), results }, result, done };
}

export interface BallTrackSummary {
  rounds: number;
  perfect: number;
  found: number;
  totalTargets: number;
  accuracy: number;
  maxTargets: number;
  meanTargets: number;
  /** Σ targets × found over rounds: points scale with how many you had to track. */
  weightedFound: number;
  /** Σ targets over perfect rounds. */
  weightedPerfect: number;
}

export function summarize(results: readonly RoundResult[]): BallTrackSummary {
  const total = results.reduce((s, r) => s + r.targets, 0);
  const found = results.reduce((s, r) => s + r.found, 0);
  return {
    rounds: results.length,
    perfect: results.filter((r) => r.perfect).length,
    found,
    totalTargets: total,
    accuracy: total ? round((found / total) * 100) : 0,
    maxTargets: results.reduce((m, r) => Math.max(m, r.targets), 0),
    meanTargets: results.length ? round(total / results.length, 1) : 0,
    weightedFound: results.reduce((s, r) => s + r.targets * r.found, 0),
    weightedPerfect: results.reduce((s, r) => s + (r.perfect ? r.targets : 0), 0),
  };
}
