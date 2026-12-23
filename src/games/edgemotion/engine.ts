import { median } from '../../core/trials/stats';
import { seededRng, type Rng } from '../../core/utils/random';
import type { EdgeMotionSettings } from './settings';

/*
 * Each trial: patches of dots sit on a ring around the middle. Every dot in a patch moves the same way,
 * and every patch moves the same way, except one, which drifts at an angle to the rest. Tap the odd patch.
 * A 2-down-1-up staircase sets the level: each level up alternately pushes the ring further out and makes
 * the odd patch's angle smaller.
 */

/* ---------- field and patches ---------- */

/** The field runs from -FIELD to FIELD units on both axes. */
export const FIELD = 100;
/** Radius of one patch, in field units. */
export const PATCH_R = 12;
export const DOTS_PER_PATCH = 16;
/** Dot speed in field units per second; slower with reduced motion. */
export const DOT_SPEED = 30;
export const REDUCED_MOTION_SPEED = 15;
/** Patches move in fixed steps of this many ms, so they look the same at any frame rate. */
export const STEP_MS = 1000 / 60;
/** Each dot lives this many steps, then reappears somewhere random in its patch. */
export const DOT_LIFE_STEPS = 20;

/** Distance of the patch centers from the middle, as a share of the field's half width. */
export const DISTANCES = [0.38, 0.46, 0.54, 0.62, 0.7, 0.78, 0.86] as const;
/** Angle between the odd patch's drift and the others', degrees. */
export const DIFFERENCES = [90, 70, 55, 42, 32, 25, 20, 16, 12] as const;
export const MAX_LEVEL = 2 * (DIFFERENCES.length - 1);

export interface Stage {
  /** 0–1 share of the half width. */
  distance: number;
  /** Degrees. */
  difference: number;
}

/** Level 0 is the starting distance with the widest angle; odd levels push out, even levels narrow the angle. */
export function stageFor(level: number, startDistance: number): Stage {
  const l = Math.max(0, Math.min(MAX_LEVEL, level));
  return {
    distance: DISTANCES[Math.min(DISTANCES.length - 1, startDistance + Math.ceil(l / 2))],
    difference: DIFFERENCES[Math.min(DIFFERENCES.length - 1, Math.floor(l / 2))],
  };
}

/** Patch centers, clockwise from `rotation` degrees (0 = straight up). */
export function patchCenters(count: number, distance: number, rotation: number): { x: number; y: number }[] {
  return Array.from({ length: count }, (_, i) => {
    const a = ((rotation + (i * 360) / count - 90) * Math.PI) / 180;
    return { x: Math.cos(a) * distance * FIELD, y: Math.sin(a) * distance * FIELD };
  });
}

export interface Dot {
  x: number;
  y: number;
  life: number;
}

export interface Patch {
  cx: number;
  cy: number;
  /** Drift angle in degrees, clockwise from right (y grows downward). */
  angle: number;
  /** Dot positions relative to the patch center. */
  dots: Dot[];
}

function pointInPatch(rng: Rng): { x: number; y: number } {
  const r = PATCH_R * Math.sqrt(rng());
  const a = rng() * Math.PI * 2;
  return { x: r * Math.cos(a), y: r * Math.sin(a) };
}

/** Drift angles of all patches: the odd one is turned by `difference` from the rest. */
export function patchAngles(trial: Pick<Trial, 'odd' | 'baseAngle' | 'turn'>, count: number, difference: number): number[] {
  return Array.from({ length: count }, (_, i) => (i === trial.odd ? (trial.baseAngle + trial.turn * difference + 360) % 360 : trial.baseAngle));
}

export function createPatches(trial: Trial, count: number, stage: Stage): Patch[] {
  const rng = seededRng(trial.seed);
  const angles = patchAngles(trial, count, stage.difference);
  return patchCenters(count, stage.distance, trial.rotation).map((c, i) => ({
    cx: c.x,
    cy: c.y,
    angle: angles[i],
    dots: Array.from({ length: DOTS_PER_PATCH }, () => ({ ...pointInPatch(rng), life: 1 + Math.floor(rng() * DOT_LIFE_STEPS) })),
  }));
}

/** Moves every dot one step (in place). A dot leaving its patch comes back in on the opposite side. */
export function stepPatches(patches: Patch[], speed: number, rng: Rng): void {
  const dist = (speed * STEP_MS) / 1000;
  for (const p of patches) {
    const a = (p.angle * Math.PI) / 180;
    const sx = Math.cos(a) * dist;
    const sy = Math.sin(a) * dist;
    for (const d of p.dots) {
      d.life -= 1;
      if (d.life <= 0) {
        Object.assign(d, pointInPatch(rng));
        d.life = DOT_LIFE_STEPS;
        continue;
      }
      d.x += sx;
      d.y += sy;
      const m = Math.hypot(d.x, d.y);
      if (m > PATCH_R) {
        const f = -(2 * PATCH_R - m) / m;
        d.x *= f;
        d.y *= f;
      }
    }
  }
}

/* ---------- trials and the staircase ---------- */

export const FIXATION_MIN_MS = 500;
export const FIXATION_SPREAD_MS = 500;
/** No answer this long after the dots appear is a timeout. */
export const RESPONSE_LIMIT_MS = 5000;
/** Right answers in a row needed to go up a level. */
export const UP_AFTER = 2;

export interface Trial {
  /** Index of the odd patch. */
  odd: number;
  /** Drift of the other patches, degrees. */
  baseAngle: number;
  /** Which way the odd patch is turned: 1 clockwise, -1 counterclockwise. */
  turn: 1 | -1;
  /** Ring rotation, degrees, so the patches are not always in the same spots. */
  rotation: number;
  fixationMs: number;
  seed: number;
}

export type Result = 'correct' | 'wrong' | 'timeout';

export interface TrialRecord {
  odd: number;
  answer: number | null;
  result: Result;
  rtMs: number | null;
  level: number;
  distance: number;
  difference: number;
}

export interface EdgeMotionState {
  patches: number;
  viewMs: number;
  startDistance: number;
  trials: Trial[];
  records: TrialRecord[];
  level: number;
  /** Right answers in a row since the level last changed. */
  streak: number;
}

export function randomFixation(rng: Rng = Math.random): number {
  return Math.round(FIXATION_MIN_MS + rng() * FIXATION_SPREAD_MS);
}

function randomTrial(patches: number, odd: number, rng: Rng): Trial {
  return {
    odd,
    baseAngle: Math.floor(rng() * 360),
    turn: rng() < 0.5 ? 1 : -1,
    rotation: Math.floor(rng() * (360 / patches)),
    fixationMs: randomFixation(rng),
    seed: Math.floor(rng() * 4294967296),
  };
}

/** Exactly one odd patch per trial, spread evenly over the positions, never the same spot twice running. */
export function buildTrials(settings: EdgeMotionSettings, rng: Rng = Math.random): Trial[] {
  const n = settings.patches;
  const bag: number[] = [];
  const out: Trial[] = [];
  let last = -1;
  for (let i = 0; i < settings.trials; i++) {
    if (!bag.length) for (let k = 0; k < n; k++) bag.push(k);
    let pick = Math.floor(rng() * bag.length);
    if (bag[pick] === last && bag.length > 1) pick = (pick + 1) % bag.length;
    const odd = bag.splice(pick, 1)[0];
    last = odd;
    out.push(randomTrial(n, odd, rng));
  }
  return out;
}

export function createGame(settings: EdgeMotionSettings, rng: Rng = Math.random): EdgeMotionState {
  return {
    patches: settings.patches,
    viewMs: settings.viewMs,
    startDistance: settings.startDistance,
    trials: buildTrials(settings, rng),
    records: [],
    level: 0,
    streak: 0,
  };
}

export const currentTrial = (s: EdgeMotionState): Trial | undefined => s.trials[s.records.length];
export const isDone = (s: EdgeMotionState) => s.records.length >= s.trials.length;
export const currentStage = (s: EdgeMotionState): Stage => stageFor(s.level, s.startDistance);

/** Two right in a row: one level up. A wrong answer or none: one level down. */
export function nextLevel(s: Pick<EdgeMotionState, 'level' | 'streak'>, correct: boolean): Pick<EdgeMotionState, 'level' | 'streak'> {
  if (!correct) return { level: Math.max(0, s.level - 1), streak: 0 };
  if (s.streak + 1 >= UP_AFTER) return { level: Math.min(MAX_LEVEL, s.level + 1), streak: 0 };
  return { level: s.level, streak: s.streak + 1 };
}

function record(state: EdgeMotionState, answer: number | null, rtMs: number | null) {
  const trial = currentTrial(state);
  if (!trial) throw new Error('No trial in progress');
  const stage = currentStage(state);
  const result: Result = answer == null ? 'timeout' : answer === trial.odd ? 'correct' : 'wrong';
  const rec: TrialRecord = {
    odd: trial.odd,
    answer,
    result,
    rtMs: rtMs == null ? null : Math.round(rtMs),
    level: state.level,
    distance: stage.distance,
    difference: stage.difference,
  };
  const next: EdgeMotionState = { ...state, ...nextLevel(state, result === 'correct'), records: [...state.records, rec] };
  return { state: next, record: rec, done: isDone(next) };
}

/** Tapped patch `index`, `rtMs` after the dots appeared. */
export const answer = (state: EdgeMotionState, index: number, rtMs: number) => record(state, index, rtMs);
/** No answer within RESPONSE_LIMIT_MS. */
export const timeout = (state: EdgeMotionState) => record(state, null, null);

/** Gives the current trial new patches, so a replay after a pause is fresh. */
export function rerollTrial(state: EdgeMotionState, rng: Rng = Math.random): EdgeMotionState {
  const i = state.records.length;
  if (i >= state.trials.length) return state;
  const trials = state.trials.slice();
  trials[i] = { ...randomTrial(state.patches, trials[i].odd, rng) };
  return { ...state, trials };
}

/* ---------- points ---------- */

export const BASE_POINTS = 10;
/** Points for a right answer: 10, + up to 20 for distance, + up to 26 for a small angle. */
export function pointsFor(distance: number, difference: number): number {
  return Math.round(BASE_POINTS + distance * 20 + (90 - difference) / 3);
}

export const pctOf = (distance: number) => `${Math.round(distance * 100)}%`;

export interface EdgeMotionSummary {
  correct: number;
  wrong: number;
  timeouts: number;
  accuracy: number;
  correctPoints: number;
  medianRtMs: number;
  /** Farthest distance answered right (0 if none). */
  farthest: number;
  /** Smallest angle answered right (0 if none). */
  smallestDifference: number;
  topLevel: number;
}

export function summarize(state: EdgeMotionState): EdgeMotionSummary {
  const right = state.records.filter((r) => r.result === 'correct');
  return {
    correct: right.length,
    wrong: state.records.filter((r) => r.result === 'wrong').length,
    timeouts: state.records.filter((r) => r.result === 'timeout').length,
    accuracy: state.records.length ? Math.round((right.length / state.records.length) * 100) : 0,
    correctPoints: right.reduce((a, r) => a + pointsFor(r.distance, r.difference), 0),
    medianRtMs: right.length ? Math.round(median(right.map((r) => r.rtMs ?? 0))) : 0,
    farthest: right.length ? Math.max(...right.map((r) => r.distance)) : 0,
    smallestDifference: right.length ? Math.min(...right.map((r) => r.difference)) : 0,
    topLevel: right.reduce((a, r) => Math.max(a, r.level), 0),
  };
}
