import { median } from '../../core/trials/stats';
import { seededRng, shuffle, type Rng } from '../../core/utils/random';
import type { DriftDotsSettings } from './settings';

/*
 * Each trial: a cloud of dots moves for a moment. A share of them (the coherence) all step the same way;
 * the rest step in random directions. Say which way the group drifted. A 2-down-1-up staircase sets the
 * coherence: two right answers in a row make it lower, a wrong one (or no answer) makes it higher. It
 * settles where you are right about 71% of the time: that is your motion threshold.
 */

export type Dir = 'up' | 'up-right' | 'right' | 'down-right' | 'down' | 'down-left' | 'left' | 'up-left';
export const DIRS_8: Dir[] = ['up', 'up-right', 'right', 'down-right', 'down', 'down-left', 'left', 'up-left'];
export const DIRS_4: Dir[] = ['up', 'right', 'down', 'left'];
export const dirsFor = (count: number): Dir[] => (count === 8 ? DIRS_8 : DIRS_4);

/** Screen angle of each direction in degrees, clockwise from right (y grows downward). */
export const DIR_ANGLE: Record<Dir, number> = {
  right: 0,
  'down-right': 45,
  down: 90,
  'down-left': 135,
  left: 180,
  'up-left': 225,
  up: 270,
  'up-right': 315,
};
export const DIR_GLYPH: Record<Dir, string> = {
  up: '↑',
  'up-right': '↗',
  right: '→',
  'down-right': '↘',
  down: '↓',
  'down-left': '↙',
  left: '←',
  'up-left': '↖',
};

/* ---------- the cloud ---------- */

/** The dots live in a circle of this radius (units) around (0, 0). */
export const APERTURE = 100;
export const DOT_COUNT = 100;
/** Dot speed in units per second; slower with reduced motion. */
export const DOT_SPEED = 80;
export const REDUCED_MOTION_SPEED = 40;
/** The cloud moves in fixed steps of this many ms, so it looks the same at any frame rate. */
export const STEP_MS = 1000 / 60;
/** Each dot lives this many steps, then reappears somewhere random, so no single dot can be followed. */
export const DOT_LIFE_STEPS = 12;

export interface Dot {
  x: number;
  y: number;
  /** Steps left before the dot moves to a random spot. */
  life: number;
}

export interface Cloud {
  dots: Dot[];
  rng: Rng;
}

function randomPoint(rng: Rng): { x: number; y: number } {
  const r = APERTURE * Math.sqrt(rng());
  const a = rng() * Math.PI * 2;
  return { x: r * Math.cos(a), y: r * Math.sin(a) };
}

/** A fresh cloud spread evenly over the circle, with staggered lifetimes. */
export function createCloud(seed: number, count = DOT_COUNT): Cloud {
  const rng = seededRng(seed);
  const dots = Array.from({ length: count }, () => ({ ...randomPoint(rng), life: 1 + Math.floor(rng() * DOT_LIFE_STEPS) }));
  return { dots, rng };
}

/**
 * Moves every dot one step (in place). Exactly round(coherence × dots) dots, picked anew each step, move
 * in `dir`; the others move the same distance in random directions. A dot that leaves the circle comes
 * back in on the opposite side.
 */
export function stepCloud(cloud: Cloud, dir: Dir, coherence: number, speed: number): void {
  const { dots, rng } = cloud;
  const dist = (speed * STEP_MS) / 1000;
  const a = (DIR_ANGLE[dir] * Math.PI) / 180;
  const sx = Math.cos(a) * dist;
  const sy = Math.sin(a) * dist;
  const signal = Math.round(Math.min(1, Math.max(0, coherence)) * dots.length);
  const order = shuffle(
    dots.map((_, i) => i),
    rng,
  );
  for (let k = 0; k < order.length; k++) {
    const d = dots[order[k]];
    d.life -= 1;
    if (d.life <= 0) {
      Object.assign(d, randomPoint(rng));
      d.life = DOT_LIFE_STEPS;
      continue;
    }
    if (k < signal) {
      d.x += sx;
      d.y += sy;
    } else {
      const r = rng() * Math.PI * 2;
      d.x += Math.cos(r) * dist;
      d.y += Math.sin(r) * dist;
    }
    const m = Math.hypot(d.x, d.y);
    if (m > APERTURE) {
      // Mirror through the middle: a dot just past one edge comes in just inside the other.
      const f = -(2 * APERTURE - m) / m;
      d.x *= f;
      d.y *= f;
    }
  }
}

/* ---------- trials and the staircase ---------- */

/** Fixation before the dots: 500 ms plus up to 500 ms. */
export const FIXATION_MIN_MS = 500;
export const FIXATION_SPREAD_MS = 500;
/** No answer this long after the dots appear is a timeout. */
export const RESPONSE_LIMIT_MS = 5000;

export const START_COHERENCE = 0.5;
export const MIN_COHERENCE = 0.02;
export const MAX_COHERENCE = 1;
/** Right answers in a row needed to lower the coherence. */
export const DOWN_AFTER = 2;
export const DOWN_FACTOR = 0.8;
export const UP_FACTOR = 1.25;
/** The threshold is the geometric mean of the last few reversals, leaving out the first ones. */
export const THRESHOLD_REVERSALS = 6;
export const SKIP_REVERSALS = 2;

/** Higher levels show the dots for less time: level 2 at 20% coherence or less, level 3 at 10% or less. */
export const LEVEL_VIEW_FACTOR = { 1: 1, 2: 0.85, 3: 0.7 } as const;
export type Level = keyof typeof LEVEL_VIEW_FACTOR;
export function levelOf(coherence: number): Level {
  return coherence <= 0.1 + 1e-9 ? 3 : coherence <= 0.2 + 1e-9 ? 2 : 1;
}
export function viewTimeFor(baseMs: number, coherence: number): number {
  return Math.round(baseMs * LEVEL_VIEW_FACTOR[levelOf(coherence)]);
}

export interface Trial {
  dir: Dir;
  fixationMs: number;
  /** Seeds the trial's cloud. */
  seed: number;
}

export type Result = 'correct' | 'wrong' | 'timeout';

export interface TrialRecord {
  dir: Dir;
  answer: Dir | null;
  result: Result;
  /** Dots on → answer, ms; null for a timeout. */
  rtMs: number | null;
  /** Coherence on this trial (0–1). */
  coherence: number;
  /** How long the dots were set to move, ms. */
  viewMs: number;
  level: Level;
}

export interface DriftDotsState {
  viewMs: number;
  trials: Trial[];
  records: TrialRecord[];
  coherence: number;
  /** Right answers in a row since the coherence last changed. */
  streak: number;
  /** The last change of coherence: -1 down, 1 up, 0 none yet. */
  lastMove: -1 | 0 | 1;
  /** Coherence at each reversal (where the staircase turned around). */
  reversals: number[];
}

export function randomFixation(rng: Rng = Math.random): number {
  return Math.round(FIXATION_MIN_MS + rng() * FIXATION_SPREAD_MS);
}

/** Directions come up equally often (as near as the count allows), in random order. */
export function buildTrials(settings: DriftDotsSettings, rng: Rng = Math.random): Trial[] {
  const dirs = dirsFor(settings.directions);
  const list = shuffle(
    Array.from({ length: settings.trials }, (_, i) => dirs[i % dirs.length]),
    rng,
  );
  return list.map((dir) => ({ dir, fixationMs: randomFixation(rng), seed: Math.floor(rng() * 4294967296) }));
}

export function createGame(settings: DriftDotsSettings, rng: Rng = Math.random): DriftDotsState {
  return {
    viewMs: settings.viewMs,
    trials: buildTrials(settings, rng),
    records: [],
    coherence: START_COHERENCE,
    streak: 0,
    lastMove: 0,
    reversals: [],
  };
}

export function currentTrial(state: DriftDotsState): Trial | undefined {
  return state.trials[state.records.length];
}

export function isDone(state: DriftDotsState): boolean {
  return state.records.length >= state.trials.length;
}

/** How long the dots move on the current trial. */
export function currentViewMs(state: DriftDotsState): number {
  return viewTimeFor(state.viewMs, state.coherence);
}

const roundCoh = (c: number) => Math.round(c * 1000) / 1000;

/** The staircase after one answer. */
export function nextStair(
  s: Pick<DriftDotsState, 'coherence' | 'streak' | 'lastMove' | 'reversals'>,
  correct: boolean,
): Pick<DriftDotsState, 'coherence' | 'streak' | 'lastMove' | 'reversals'> {
  let move: -1 | 0 | 1 = 0;
  let streak = s.streak;
  if (correct) {
    streak += 1;
    if (streak >= DOWN_AFTER) move = -1;
  } else {
    move = 1;
  }
  if (move === 0) return { ...s, streak };
  const coherence = roundCoh(Math.min(MAX_COHERENCE, Math.max(MIN_COHERENCE, s.coherence * (move < 0 ? DOWN_FACTOR : UP_FACTOR))));
  const reversed = s.lastMove !== 0 && s.lastMove !== move;
  return { coherence, streak: 0, lastMove: move, reversals: reversed ? [...s.reversals, s.coherence] : s.reversals };
}

function record(state: DriftDotsState, answer: Dir | null, rtMs: number | null) {
  const trial = currentTrial(state);
  if (!trial) throw new Error('No trial in progress');
  const result: Result = answer == null ? 'timeout' : answer === trial.dir ? 'correct' : 'wrong';
  const rec: TrialRecord = {
    dir: trial.dir,
    answer,
    result,
    rtMs: rtMs == null ? null : Math.round(rtMs),
    coherence: state.coherence,
    viewMs: currentViewMs(state),
    level: levelOf(state.coherence),
  };
  const next: DriftDotsState = { ...state, ...nextStair(state, result === 'correct'), records: [...state.records, rec] };
  return { state: next, record: rec, done: isDone(next) };
}

/** An answer `rtMs` after the dots appeared. */
export function answer(state: DriftDotsState, dir: Dir, rtMs: number) {
  return record(state, dir, rtMs);
}

/** No answer within RESPONSE_LIMIT_MS. */
export function timeout(state: DriftDotsState) {
  return record(state, null, null);
}

/** Gives the current trial a new cloud and fixation time, so a replay after a pause is fresh. */
export function rerollTrial(state: DriftDotsState, rng: Rng = Math.random): DriftDotsState {
  const i = state.records.length;
  if (i >= state.trials.length) return state;
  const trials = state.trials.slice();
  trials[i] = { ...trials[i], fixationMs: randomFixation(rng), seed: Math.floor(rng() * 4294967296) };
  return { ...state, trials };
}

/** The coherence threshold (0–1): geometric mean of the last reversals, or the current coherence if there are none yet. */
export function threshold(state: Pick<DriftDotsState, 'coherence' | 'reversals'>): number {
  const usable = state.reversals.length > SKIP_REVERSALS ? state.reversals.slice(SKIP_REVERSALS) : state.reversals;
  const last = usable.slice(-THRESHOLD_REVERSALS);
  if (!last.length) return state.coherence;
  return roundCoh(Math.exp(last.reduce((a, c) => a + Math.log(c), 0) / last.length));
}

/** Points for a right answer: 10 + 50 × (1 − coherence), so 35 at 50% and 58 at 5%. */
export const BASE_POINTS = 10;
export const COHERENCE_POINTS = 50;
export function pointsFor(coherence: number): number {
  return Math.round(BASE_POINTS + COHERENCE_POINTS * (1 - coherence));
}

/** A coherence as a percent with at most one decimal, e.g. 0.125 → "12.5%". */
export function pct(coherence: number): string {
  return `${Math.round(coherence * 1000) / 10}%`;
}

export interface DriftDotsSummary {
  correct: number;
  wrong: number;
  timeouts: number;
  accuracy: number;
  correctPoints: number;
  medianRtMs: number;
  /** Threshold coherence, 0–1. */
  threshold: number;
  /** Lowest coherence answered right, 0–1 (1 if none). */
  bestCoherence: number;
  reversals: number;
  topLevel: Level;
}

export function summarize(state: DriftDotsState): DriftDotsSummary {
  const right = state.records.filter((r) => r.result === 'correct');
  return {
    correct: right.length,
    wrong: state.records.filter((r) => r.result === 'wrong').length,
    timeouts: state.records.filter((r) => r.result === 'timeout').length,
    accuracy: state.records.length ? Math.round((right.length / state.records.length) * 100) : 0,
    correctPoints: right.reduce((a, r) => a + pointsFor(r.coherence), 0),
    medianRtMs: Math.round(median(right.map((r) => r.rtMs ?? 0))),
    threshold: threshold(state),
    bestCoherence: right.length ? Math.min(...right.map((r) => r.coherence)) : 1,
    reversals: state.reversals.length,
    topLevel: state.records.reduce<Level>((a, r) => (r.level > a ? r.level : a), 1),
  };
}
