import type { Rng } from '../../core/utils/random';
import { MAX_FISH, MIN_FISH, type FishFeedSettings } from './settings';

/** Pond width ÷ height. Fish positions are in pond widths: x in [0, 1], y in [0, 1 / POND_ASPECT]. */
export const POND_ASPECT = 4 / 3;
export const POND_HEIGHT = 1 / POND_ASPECT;
/** Each step past MAX_FISH makes the fish this much faster. */
export const SPEED_UP_STEP = 0.1;
/** Double feeds in a round that take a fish away in adaptive mode. */
export const MISTAKES_TO_DROP = 2;

const TAU = Math.PI * 2;
/** Largest turn rate a fish drifts to, radians per second, and how fast the turn rate itself wanders. */
const MAX_TURN_RATE = 1.6;
const TURN_JITTER = 4;

export interface Fish {
  x: number;
  y: number;
  /** Heading, radians (0 = right). */
  angle: number;
  /** Current turn rate, radians per second: it wanders, so fish swim in lazy curves that cross. */
  turn: number;
  /** Own pace, ×0.85–1.15 of the round speed, so fish drift apart and overtake each other. */
  pace: number;
}

/** Fish length in pond widths: a little smaller in a crowded pond. Fish are drawn 2:1 (length:height). */
export function fishLength(count: number): number {
  return count <= 6 ? 0.15 : count <= 9 ? 0.13 : 0.115;
}

/** Fish start spread out (not on top of each other) and heading every which way. */
export function spawnFish(count: number, rng: Rng = Math.random): Fish[] {
  const len = fishLength(count);
  const mx = len / 2;
  const my = len / 4;
  const fish: Fish[] = [];
  for (let tries = 0; fish.length < count; tries++) {
    const x = mx + rng() * (1 - 2 * mx);
    const y = my + rng() * (POND_HEIGHT - 2 * my);
    // Spread them out at first; give up on the gap if the pond is too crowded.
    if (tries < 2000 && fish.some((f) => Math.abs(f.x - x) < len && Math.abs(f.y - y) < len / 2)) continue;
    fish.push({ x, y, angle: rng() * TAU, turn: (rng() * 2 - 1) * MAX_TURN_RATE, pace: 0.85 + rng() * 0.3 });
  }
  return fish;
}

/**
 * Swims every fish on by `dtSec` at `speed` pond widths per second. Fish don't bump into each other (they
 * can pass over and under), and turn back from the edges. Long frames are cut into short steps.
 */
export function swim(fish: readonly Fish[], dtSec: number, speed: number, rng: Rng = Math.random): Fish[] {
  const len = fishLength(fish.length);
  const mx = len / 2;
  const my = len / 4;
  const out = fish.map((f) => ({ ...f }));
  const sub = Math.max(1, Math.ceil(dtSec / 0.02));
  const dt = dtSec / sub;
  for (let k = 0; k < sub; k++) {
    for (const f of out) {
      f.turn += (rng() * 2 - 1) * TURN_JITTER * dt;
      f.turn = Math.max(-MAX_TURN_RATE, Math.min(MAX_TURN_RATE, f.turn));
      f.angle = (f.angle + f.turn * dt) % TAU;
      const v = speed * f.pace;
      f.x += Math.cos(f.angle) * v * dt;
      f.y += Math.sin(f.angle) * v * dt;
      // Edges: mirror the heading so the fish swims back in.
      if (f.x < mx || f.x > 1 - mx) {
        f.x = Math.min(1 - mx, Math.max(mx, f.x));
        f.angle = Math.PI - f.angle;
      }
      if (f.y < my || f.y > POND_HEIGHT - my) {
        f.y = Math.min(POND_HEIGHT - my, Math.max(my, f.y));
        f.angle = -f.angle;
      }
    }
  }
  return out;
}

export interface RoundRecord {
  fish: number;
  /** Speed-ups past MAX_FISH in this round. */
  speedUps: number;
  /** Taps on a fish that had already eaten. */
  doubleFeeds: number;
  timeMs: number;
}

export interface FishFeedState {
  adaptive: boolean;
  totalRounds: number;
  fishCount: number;
  speedUps: number;
  /** Fed or not, per fish of the current round. */
  fed: boolean[];
  doubleFeeds: number;
  records: RoundRecord[];
  over: boolean;
}

export type FeedOutcome = 'fed' | 'double' | 'cleared' | 'ignored';

export function createGame(settings: FishFeedSettings): FishFeedState {
  return {
    adaptive: settings.adaptive,
    totalRounds: settings.rounds,
    fishCount: settings.startFish,
    speedUps: 0,
    fed: Array(settings.startFish).fill(false),
    doubleFeeds: 0,
    records: [],
    over: false,
  };
}

/** Speed multiplier for a round with `speedUps` steps past MAX_FISH. */
export const speedFactor = (speedUps: number) => 1 + SPEED_UP_STEP * speedUps;

/**
 * Fish and speed-ups for the next round. Growing (adaptive off): always one step up. Adaptive: one step up after a
 * clean round, one step down after MISTAKES_TO_DROP or more double feeds. A step is a fish, or a speed-up once
 * the pond holds MAX_FISH (and stepping down takes speed-ups off first).
 */
export function nextLevel(fish: number, speedUps: number, doubleFeeds: number, adaptive: boolean): { fish: number; speedUps: number } {
  const up = !adaptive || doubleFeeds === 0;
  const down = adaptive && doubleFeeds >= MISTAKES_TO_DROP;
  if (up) return fish < MAX_FISH ? { fish: fish + 1, speedUps } : { fish, speedUps: speedUps + 1 };
  if (down) return speedUps > 0 ? { fish, speedUps: speedUps - 1 } : { fish: Math.max(MIN_FISH, fish - 1), speedUps };
  return { fish, speedUps };
}

/**
 * Taps fish `id`. A hungry fish eats; a fish that has eaten already is a double feed. Feeding the last hungry
 * fish clears the round and sets up the next one (or ends the game). `timeMs` is the round's time so far.
 */
export function feed(state: FishFeedState, id: number, timeMs: number): { state: FishFeedState; outcome: FeedOutcome; record?: RoundRecord } {
  if (state.over || !Number.isInteger(id) || id < 0 || id >= state.fed.length) return { state, outcome: 'ignored' };
  if (state.fed[id]) return { state: { ...state, doubleFeeds: state.doubleFeeds + 1 }, outcome: 'double' };
  const fed = state.fed.map((f, i) => f || i === id);
  if (!fed.every(Boolean)) return { state: { ...state, fed }, outcome: 'fed' };

  const record: RoundRecord = { fish: state.fishCount, speedUps: state.speedUps, doubleFeeds: state.doubleFeeds, timeMs: Math.max(0, Math.round(timeMs)) };
  const records = [...state.records, record];
  const over = records.length >= state.totalRounds;
  if (over) return { state: { ...state, fed, records, over }, outcome: 'cleared', record };
  const next = nextLevel(state.fishCount, state.speedUps, state.doubleFeeds, state.adaptive);
  return {
    state: { ...state, fishCount: next.fish, speedUps: next.speedUps, fed: Array(next.fish).fill(false), doubleFeeds: 0, records },
    outcome: 'cleared',
    record,
  };
}

export const fedCount = (state: Pick<FishFeedState, 'fed'>) => state.fed.filter(Boolean).length;

export interface FishFeedSummary {
  rounds: number;
  fishFed: number;
  doubleFeeds: number;
  /** Rounds with no double feed. */
  cleanRounds: number;
  maxFish: number;
  /** Σ fish² over rounds: the score is 5 × this (each fish of a round of n earns 5 × n). */
  fishSquares: number;
}

export function summarize(records: readonly RoundRecord[]): FishFeedSummary {
  return {
    rounds: records.length,
    fishFed: records.reduce((s, r) => s + r.fish, 0),
    doubleFeeds: records.reduce((s, r) => s + r.doubleFeeds, 0),
    cleanRounds: records.filter((r) => r.doubleFeeds === 0).length,
    maxFish: records.reduce((m, r) => Math.max(m, r.fish), 0),
    fishSquares: records.reduce((s, r) => s + r.fish * r.fish, 0),
  };
}
