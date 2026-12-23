import { median } from '../../core/trials/stats';
import { shuffle, type Rng } from '../../core/utils/random';
import { pickLetters } from './letters';
import type { Directions, RingReaderSettings } from './settings';

/*
 * Each trial: letters flash for 150 ms in a ring around the middle, then a mask covers them and a marker
 * points to one spot. Which letter was there? A 2-down-1-up staircase sets the ring's size: two right in a
 * row make it wider, a miss brings it closer.
 */

/** Ring radius at each level, as a share of the field's half width. */
export const RADII = [0.16, 0.22, 0.28, 0.34, 0.41, 0.48, 0.56, 0.64, 0.72, 0.8] as const;
export const MAX_LEVEL = RADII.length - 1;
export const FLASH_MS = 150;
export const MASK_MS = 150;
export const FIXATION_MIN_MS = 700;
export const FIXATION_SPREAD_MS = 400;
/** In left-and-right mode the letters sit within this many degrees of straight left or right. */
export const SIDE_ARC = 36;
/** Answer choices shown as buttons. */
export const CHOICES = 6;

export type Direction = 'right' | 'down' | 'left' | 'up';
export const DIRECTIONS_ALL: Direction[] = ['right', 'down', 'left', 'up'];
export const DIRECTIONS_LR: Direction[] = ['left', 'right'];
export const directionsFor = (mode: Directions) => (mode === 'lr' ? DIRECTIONS_LR : DIRECTIONS_ALL);

/** Which way a spot is from the middle; angles are degrees clockwise from straight right (y grows downward). */
export function directionOf(angle: number): Direction {
  const a = ((angle % 360) + 360) % 360;
  if (a < 45 || a >= 315) return 'right';
  if (a < 135) return 'down';
  if (a < 225) return 'left';
  return 'up';
}

/**
 * Angles of the letters. All around: evenly spaced from a random start. Left and right: split between
 * the two sides (the extra one to the right) and spread within SIDE_ARC of straight across.
 */
export function ringAngles(count: number, mode: Directions, rng: Rng): number[] {
  if (mode === 'all') {
    const start = rng() * (360 / count);
    return Array.from({ length: count }, (_, i) => (start + (i * 360) / count) % 360);
  }
  const right = Math.ceil(count / 2);
  const left = count - right;
  const side = (center: number, k: number) => {
    const jitter = (rng() - 0.5) * 10;
    if (k === 1) return [center + jitter];
    return Array.from({ length: k }, (_, j) => center - SIDE_ARC + (2 * SIDE_ARC * j) / (k - 1) + jitter);
  };
  return [...side(0, right), ...side(180, left)].map((a) => (a + 360) % 360);
}

/** Position of a spot as a share of the half width, from the middle. */
export function spotAt(angle: number, radius: number): { x: number; y: number } {
  const a = (angle * Math.PI) / 180;
  return { x: Math.cos(a) * radius, y: Math.sin(a) * radius };
}

export interface Trial {
  letters: string[];
  angles: number[];
  /** Index of the spot the marker points to. */
  probe: number;
  /** Answer buttons: the right letter, others from the ring, and letters not shown. */
  choices: string[];
  fixationMs: number;
}

/** Picks the spot to ask about from the direction asked about least so far (ties at random). */
export function pickProbe(angles: number[], asked: Partial<Record<Direction, number>>, rng: Rng): number {
  const least = Math.min(...angles.map((a) => asked[directionOf(a)] ?? 0));
  const spots = angles.map((a, i) => ({ i, n: asked[directionOf(a)] ?? 0 })).filter((s) => s.n === least);
  return spots[Math.floor(rng() * spots.length)].i;
}

export function dealTrial(letterCount: number, mode: Directions, asked: Partial<Record<Direction, number>>, rng: Rng = Math.random): Trial {
  const letters = pickLetters(letterCount, rng);
  const angles = ringAngles(letterCount, mode, rng);
  const probe = pickProbe(angles, asked, rng);
  const target = letters[probe];
  const fromRing = shuffle(
    letters.filter((l) => l !== target),
    rng,
  ).slice(0, 3);
  const fillers = pickLetters(CHOICES - 1 - fromRing.length, rng, letters);
  return {
    letters,
    angles,
    probe,
    choices: shuffle([target, ...fromRing, ...fillers], rng),
    fixationMs: Math.round(FIXATION_MIN_MS + rng() * FIXATION_SPREAD_MS),
  };
}

/* ---------- the staircase ---------- */

export interface Stair {
  level: number;
  streak: number;
}

/** Two right in a row: a wider ring. A miss: a closer one. */
export function nextLevel(s: Stair, correct: boolean): Stair {
  if (!correct) return { level: Math.max(0, s.level - 1), streak: 0 };
  if (s.streak + 1 >= 2) return { level: Math.min(MAX_LEVEL, s.level + 1), streak: 0 };
  return { level: s.level, streak: s.streak + 1 };
}

/* ---------- records and results ---------- */

export interface TrialRecord {
  level: number;
  radius: number;
  direction: Direction;
  target: string;
  answer: string;
  correct: boolean;
  rtMs: number;
}

export interface RingState {
  mode: Directions;
  letters: number;
  total: number;
  stair: Stair;
  records: TrialRecord[];
  asked: Partial<Record<Direction, number>>;
}

export function createState(s: RingReaderSettings): RingState {
  return { mode: s.directions, letters: s.letters, total: s.trials, stair: { level: s.startLevel, streak: 0 }, records: [], asked: {} };
}

export function recordAnswer(state: RingState, trial: Trial, answer: string, rtMs: number): { state: RingState; record: TrialRecord; done: boolean } {
  const direction = directionOf(trial.angles[trial.probe]);
  const target = trial.letters[trial.probe];
  const correct = answer.toUpperCase() === target;
  const record: TrialRecord = { level: state.stair.level, radius: RADII[state.stair.level], direction, target, answer: answer.toUpperCase(), correct, rtMs: Math.round(rtMs) };
  const next: RingState = {
    ...state,
    stair: nextLevel(state.stair, correct),
    records: [...state.records, record],
    asked: { ...state.asked, [direction]: (state.asked[direction] ?? 0) + 1 },
  };
  return { state: next, record, done: next.records.length >= next.total };
}

/** Points for a right letter: 10 + 40 × the ring's radius (as a share of the half width): 16 near, 42 at the widest. */
export const pointsFor = (radius: number) => Math.round(10 + 40 * radius);

/** A ring counts as read reliably with at least 2 tries there and at least two thirds right. */
export const RELIABLE_TRIES = 2;
export const RELIABLE_SHARE = 2 / 3;

/** Widest level read reliably in each direction asked about (null where none was). */
export function widestByDirection(records: TrialRecord[], mode: Directions): Record<Direction, number | null> {
  const out = {} as Record<Direction, number | null>;
  for (const d of directionsFor(mode)) {
    const byLevel = new Map<number, { n: number; right: number }>();
    for (const r of records) {
      if (r.direction !== d) continue;
      const e = byLevel.get(r.level) ?? { n: 0, right: 0 };
      e.n++;
      if (r.correct) e.right++;
      byLevel.set(r.level, e);
    }
    let best: number | null = null;
    for (const [level, e] of byLevel) if (e.n >= RELIABLE_TRIES && e.right / e.n >= RELIABLE_SHARE && (best == null || level > best)) best = level;
    out[d] = best;
  }
  return out;
}

export interface RingSummary {
  correct: number;
  wrong: number;
  accuracy: number;
  correctPoints: number;
  medianRtMs: number;
  /** Widest level answered right at all (-1 if none). */
  widestLevel: number;
  reliable: Record<Direction, number | null>;
}

export function summarize(state: RingState): RingSummary {
  const right = state.records.filter((r) => r.correct);
  return {
    correct: right.length,
    wrong: state.records.length - right.length,
    accuracy: state.records.length ? Math.round((right.length / state.records.length) * 100) : 0,
    correctPoints: right.reduce((a, r) => a + pointsFor(r.radius), 0),
    medianRtMs: right.length ? Math.round(median(right.map((r) => r.rtMs))) : 0,
    widestLevel: right.reduce((a, r) => Math.max(a, r.level), -1),
    reliable: widestByDirection(state.records, state.mode),
  };
}

/* ---------- on screen ---------- */

/** Ring radius in CSS px in a field `halfPx` wide from the middle to the edge. */
export const radiusPx = (level: number, halfPx: number) => RADII[Math.max(0, Math.min(MAX_LEVEL, level))] * halfPx;
