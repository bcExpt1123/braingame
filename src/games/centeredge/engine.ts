import { median } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { LEVELS } from './settings';

/** The two center vehicles: same body and wheels, only the back differs. */
export const VEHICLES = ['sedan', 'hatchback'] as const;
export type VehicleId = 0 | 1;

/** Edge spots, clockwise from the top left: corners and edge middles. */
export const SPOTS = 8;
export const SPOT_NAMES = ['top left', 'top', 'top right', 'right', 'bottom right', 'bottom', 'bottom left', 'left'];
/** Field is 120 × 90 centered on 0; edge spots sit near the border. */
export const EDGE_XY: readonly { x: number; y: number }[] = [
  { x: -50, y: -36 },
  { x: 0, y: -36 },
  { x: 50, y: -36 },
  { x: 50, y: 0 },
  { x: 50, y: 36 },
  { x: 0, y: 36 },
  { x: -50, y: 36 },
  { x: -50, y: 0 },
];
/** Distractors also use a middle ring, halfway out. */
export const MID_XY: readonly { x: number; y: number }[] = EDGE_XY.map((p) => ({ x: p.x * 0.55, y: p.y * 0.6 }));

/** Distractors start at this level (200 ms) and grow by 2 per level after it. */
export const DISTRACTOR_FROM_LEVEL = LEVELS.indexOf(200);
export const MAX_DISTRACTORS = 12;

export interface Distractor {
  x: number;
  y: number;
  /** 0 triangle, 1 circle, 2 square: plain grey sign shapes. */
  kind: number;
}

export interface Trial {
  vehicle: VehicleId;
  spot: number;
  level: number;
  flashMs: number;
  distractors: Distractor[];
}

export interface Answer {
  n: number;
  vehicle: VehicleId;
  spot: number;
  flashMs: number;
  distractors: number;
  saidVehicle: VehicleId | null;
  saidSpot: number | null;
  vehicleRight: boolean;
  spotRight: boolean;
  correct: boolean;
}

export const levelOf = (ms: number) => {
  const i = LEVELS.indexOf(ms as (typeof LEVELS)[number]);
  return i < 0 ? LEVELS.indexOf(250) : i;
};

export function distractorCount(level: number, on: boolean): number {
  if (!on || level < DISTRACTOR_FROM_LEVEL) return 0;
  return Math.min(MAX_DISTRACTORS, 2 * (level - DISTRACTOR_FROM_LEVEL + 1));
}

export function createTrial(level: number, distractorsOn: boolean, prev: Trial | null, rng: Rng = Math.random): Trial {
  let spot = randomInt(SPOTS, rng);
  if (prev && spot === prev.spot) spot = (spot + 1 + randomInt(SPOTS - 1, rng)) % SPOTS;
  const pool = [...EDGE_XY.filter((_, i) => i !== spot), ...MID_XY];
  const distractors = shuffle(pool, rng)
    .slice(0, distractorCount(level, distractorsOn))
    .map((p) => ({ ...p, kind: randomInt(3, rng) }));
  return { vehicle: randomInt(2, rng) as VehicleId, spot, level, flashMs: LEVELS[level], distractors };
}

export interface Stair {
  level: number;
  /** Fully right trials in a row at this level. */
  streak: number;
  /** Flash times where the direction turned. */
  reversals: number[];
  /** Last move: -1 longer, 1 shorter, 0 none yet. */
  dir: -1 | 0 | 1;
}

export const startStair = (startMs: number): Stair => ({ level: levelOf(startMs), streak: 0, reversals: [], dir: 0 });

/** Two-down, one-up: two fully right trials in a row step to a shorter flash, any mistake to a longer one. Settles near 71% right. */
export function stepStair(s: Stair, correct: boolean): Stair {
  const move = (dir: -1 | 1): Stair => {
    const level = Math.min(LEVELS.length - 1, Math.max(0, s.level + dir));
    const reversals = s.dir !== 0 && s.dir !== dir ? [...s.reversals, LEVELS[s.level]] : s.reversals;
    return { level, streak: 0, reversals, dir };
  };
  if (!correct) return move(-1);
  if (s.streak + 1 >= 2) return move(1);
  return { ...s, streak: s.streak + 1 };
}

export function answerTrial(t: Trial, n: number, saidVehicle: VehicleId | null, saidSpot: number | null): Answer {
  const vehicleRight = saidVehicle === t.vehicle;
  const spotRight = saidSpot === t.spot;
  return { n, vehicle: t.vehicle, spot: t.spot, flashMs: t.flashMs, distractors: t.distractors.length, saidVehicle, saidSpot, vehicleRight, spotRight, correct: vehicleRight && spotRight };
}

export interface CenterEdgeSummary {
  trials: number;
  correct: number;
  vehicleRight: number;
  spotRight: number;
  accuracy: number;
  finalMs: number;
  bestMs: number;
  /** Median of the last 6 reversals, or of the last 10 flash times when there are fewer than 4. */
  thresholdMs: number;
}

export function summarize(answers: readonly Answer[], stair: Stair): CenterEdgeSummary {
  const right = answers.filter((a) => a.correct);
  const rev = stair.reversals.slice(-6);
  return {
    trials: answers.length,
    correct: right.length,
    vehicleRight: answers.filter((a) => a.vehicleRight).length,
    spotRight: answers.filter((a) => a.spotRight).length,
    accuracy: answers.length ? Math.round((right.length / answers.length) * 100) : 0,
    finalMs: LEVELS[stair.level],
    bestMs: right.length ? Math.min(...right.map((a) => a.flashMs)) : 0,
    thresholdMs: Math.round(rev.length >= 4 ? median(rev) : median(answers.slice(-10).map((a) => a.flashMs))),
  };
}
