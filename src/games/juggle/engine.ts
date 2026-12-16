import { round } from '../../core/trials/stats';
import { pickUnique, randomInt, type Rng } from '../../core/utils/random';
import type { RecallOrder } from './settings';

/* ---------- numbers ---------- */

/** `count` different digits (0–9) in random order: ball i shows numbers[i], left to right. */
export function dealNumbers(count: number, rng: Rng = Math.random): number[] {
  return pickUnique([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], count, rng);
}

/** What the player has to type: the numbers as shown, or backwards. */
export function expectedAnswer(numbers: readonly number[], order: RecallOrder): number[] {
  return order === 'reverse' ? [...numbers].reverse() : [...numbers];
}

/* ---------- the juggle ---------- */

/**
 * One flight: a ball leaves its slot at `start` and lands in another slot at `end` (ms from the
 * start of the juggle). Throws come in pairs: two balls trade places, one on a high arc and one
 * on a low arc, so they never meet in the air.
 */
export interface Throw {
  ball: number;
  from: number;
  to: number;
  start: number;
  end: number;
  high: boolean;
}

export interface JugglePlan {
  balls: number;
  durationMs: number;
  /** In start order. */
  throws: Throw[];
  /** finalSlots[ball] = the slot the ball lands in at the end. */
  finalSlots: number[];
}

/** A new pair of throws starts this often, if two balls are free. */
export const CADENCE_MS = 280;
/** A flight takes this long, give or take {@link FLIGHT_SPREAD_MS}. */
export const FLIGHT_MS = 720;
export const FLIGHT_SPREAD_MS = 120;
/** A ball rests at least this long in its slot between flights. */
export const REST_MS = 120;
/** The last throws land at least this long before the juggle ends, so every ball is seen to stop. */
export const SETTLE_MS = 250;

/**
 * Plans a juggle of `durationMs`: every {@link CADENCE_MS} two free balls (picked at random) trade
 * places, so several pairs are often in the air at once. A plan that would put every ball back
 * where it began is drawn again.
 */
export function planJuggle(balls: number, durationMs: number, rng: Rng = Math.random): JugglePlan {
  for (let tries = 0; ; tries++) {
    const plan = drawPlan(balls, durationMs, rng);
    if (tries >= 20 || plan.finalSlots.some((s, i) => s !== i)) return plan;
  }
}

function drawPlan(balls: number, durationMs: number, rng: Rng): JugglePlan {
  const slots = Array.from({ length: balls }, (_, i) => i);
  const freeAt = new Array<number>(balls).fill(0);
  const throws: Throw[] = [];
  const lastStart = durationMs - SETTLE_MS - FLIGHT_MS - FLIGHT_SPREAD_MS;
  for (let t = 0; t <= lastStart; t += CADENCE_MS) {
    const free = slots.map((_, i) => i).filter((i) => freeAt[i] <= t);
    if (free.length < 2) continue;
    const [a, b] = pickUnique(free, 2, rng);
    const flight = FLIGHT_MS - FLIGHT_SPREAD_MS + randomInt(FLIGHT_SPREAD_MS * 2 + 1, rng);
    // Which of the two takes the high arc is random.
    const aHigh = rng() < 0.5;
    throws.push({ ball: a, from: slots[a], to: slots[b], start: t, end: t + flight, high: aHigh });
    throws.push({ ball: b, from: slots[b], to: slots[a], start: t, end: t + flight, high: !aHigh });
    [slots[a], slots[b]] = [slots[b], slots[a]];
    freeAt[a] = freeAt[b] = t + flight + REST_MS;
  }
  return { balls, durationMs, throws, finalSlots: slots };
}

/** Where a ball rests, as a fraction of the stage width: slots are spread evenly across it. */
export function slotX(slot: number, balls: number): number {
  return (slot + 0.5) / balls;
}

/** Resting height (fraction of the stage height from the top) and the peaks of the two arcs. */
export const REST_Y = 0.8;
export const HIGH_PEAK_Y = 0.12;
export const LOW_PEAK_Y = 0.45;

export interface BallPos {
  x: number;
  y: number;
  /** The throw the ball is in at this moment, if any. */
  flight: Throw | null;
  /** 0 → 1 through that throw. */
  progress: number;
}

/** A ball's place at `t` ms into the juggle: in its slot, or on a parabola between two slots. */
export function ballAt(plan: JugglePlan, ball: number, t: number): BallPos {
  let slot = ball;
  for (const th of plan.throws) {
    if (th.ball !== ball || th.start > t) continue;
    if (t >= th.end) {
      slot = th.to;
      continue;
    }
    const p = (t - th.start) / (th.end - th.start);
    const peak = th.high ? HIGH_PEAK_Y : LOW_PEAK_Y;
    const x = slotX(th.from, plan.balls) + (slotX(th.to, plan.balls) - slotX(th.from, plan.balls)) * p;
    const y = REST_Y - (REST_Y - peak) * 4 * p * (1 - p);
    return { x, y, flight: th, progress: p };
  }
  return { x: slotX(slot, plan.balls), y: REST_Y, flight: null, progress: 0 };
}

/* ---------- rounds ---------- */

export interface RoundResult {
  /** numbers[i] was on ball i, left to right, when they were shown. */
  numbers: number[];
  expected: number[];
  answer: number[];
  /** Positions typed right. */
  correct: number;
  perfect: boolean;
}

/** Marks an answer place by place: a number counts only in its own place. */
export function checkAnswer(numbers: readonly number[], answer: readonly number[], order: RecallOrder): RoundResult {
  const expected = expectedAnswer(numbers, order);
  const correct = expected.filter((n, i) => answer[i] === n).length;
  return { numbers: [...numbers], expected, answer: [...answer], correct, perfect: correct === expected.length };
}

export interface JuggleSummary {
  rounds: number;
  perfect: number;
  correct: number;
  total: number;
  accuracy: number;
  /** Right numbers per place in the answer, as a share: shows where the order breaks down. */
  byPlace: number[];
}

export function summarize(results: readonly RoundResult[]): JuggleSummary {
  const total = results.reduce((s, r) => s + r.expected.length, 0);
  const correct = results.reduce((s, r) => s + r.correct, 0);
  const places = results.reduce((m, r) => Math.max(m, r.expected.length), 0);
  const byPlace = Array.from({ length: places }, (_, i) => {
    const rs = results.filter((r) => i < r.expected.length);
    return rs.length ? round((rs.filter((r) => r.answer[i] === r.expected[i]).length / rs.length) * 100) : 0;
  });
  return {
    rounds: results.length,
    perfect: results.filter((r) => r.perfect).length,
    correct,
    total,
    accuracy: total ? round((correct / total) * 100) : 0,
    byPlace,
  };
}
