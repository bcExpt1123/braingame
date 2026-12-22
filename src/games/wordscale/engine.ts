import { median, round } from '../../core/trials/stats';
import { shuffle, type Rng } from '../../core/utils/random';
import { SCALES, type Scale } from './scales';
import type { WordScaleSettings } from './settings';

/*
 * A few words from one scale (cool, warm, scorching …) in a jumbled pool. Tap them in order from
 * least to most. Each word in its right place scores, and a fully right scale earns a bonus.
 */

export const POINTS_PER_WORD = 10;
export const PERFECT_BONUS = 30;

export interface Puzzle {
  scale: Scale;
  /** The words in the right order, least to most. */
  order: string[];
  /** The same words, jumbled, as offered. */
  pool: string[];
}

export interface PuzzleRecord {
  topic: string;
  order: string[];
  /** What was placed in each slot (null: left empty when time ran out). */
  given: (string | null)[];
  rightPlaces: number;
  perfect: boolean;
  timedOut: boolean;
  points: number;
  rtMs: number;
}

export interface WordScaleState {
  limitMs: number;
  puzzles: Puzzle[];
  /** Pool indexes placed so far, in slot order. */
  placed: number[];
  records: PuzzleRecord[];
}

/** `count` of the scale's five words, keeping their order, and a jumbled pool that isn't already in order. */
export function makePuzzle(scale: Scale, count: number, rng: Rng = Math.random): Puzzle {
  const keep = shuffle([0, 1, 2, 3, 4], rng)
    .slice(0, count)
    .sort((a, b) => a - b);
  const order = keep.map((i) => scale.words[i]);
  let pool = shuffle(order, rng);
  while (pool.every((w, i) => w === order[i])) pool = shuffle(order, rng);
  return { scale, order, pool };
}

export function createGame(settings: WordScaleSettings, rng: Rng = Math.random): WordScaleState {
  const scales = shuffle(SCALES, rng).slice(0, settings.puzzles);
  return { limitMs: settings.limitSec * 1000, puzzles: scales.map((sc) => makePuzzle(sc, settings.words, rng)), placed: [], records: [] };
}

export const currentPuzzle = (s: WordScaleState): Puzzle | undefined => s.puzzles[s.records.length];
export const isDone = (s: WordScaleState) => s.records.length >= s.puzzles.length;

export function pointsFor(rightPlaces: number, count: number): number {
  return rightPlaces * POINTS_PER_WORD + (rightPlaces === count ? PERFECT_BONUS : 0);
}

/** Ends the puzzle on screen with what has been placed. */
export function check(state: WordScaleState, rtMs: number, timedOut = false): { state: WordScaleState; record: PuzzleRecord } | null {
  const p = currentPuzzle(state);
  if (!p) return null;
  const given = p.order.map((_, i) => (i < state.placed.length ? p.pool[state.placed[i]] : null));
  const rightPlaces = given.filter((w, i) => w === p.order[i]).length;
  const record: PuzzleRecord = {
    topic: p.scale.topic,
    order: p.order,
    given,
    rightPlaces,
    perfect: rightPlaces === p.order.length,
    timedOut,
    points: pointsFor(rightPlaces, p.order.length),
    rtMs: Math.max(0, Math.round(rtMs)),
  };
  return { state: { ...state, placed: [], records: [...state.records, record] }, record };
}

/**
 * Puts pool word `index` in the next empty slot. Placing the last word checks the puzzle.
 * A word already placed, or an index off the pool, is ignored.
 */
export function place(state: WordScaleState, index: number, rtMs: number): { state: WordScaleState; record?: PuzzleRecord } {
  const p = currentPuzzle(state);
  if (!p || !Number.isInteger(index) || index < 0 || index >= p.pool.length || state.placed.includes(index)) return { state };
  const next = { ...state, placed: [...state.placed, index] };
  if (next.placed.length < p.pool.length) return { state: next };
  return check(next, rtMs)!;
}

/** Takes the word out of slot `slot` and moves the later ones up. */
export function unplace(state: WordScaleState, slot: number): WordScaleState {
  if (slot < 0 || slot >= state.placed.length) return state;
  return { ...state, placed: state.placed.filter((_, i) => i !== slot) };
}

export interface WordScaleSummary {
  puzzles: number;
  perfect: number;
  rightPlaces: number;
  totalPlaces: number;
  points: number;
  timeouts: number;
  medianRtMs: number;
}

export function summarize(state: WordScaleState): WordScaleSummary {
  const r = state.records;
  return {
    puzzles: r.length,
    perfect: r.filter((x) => x.perfect).length,
    rightPlaces: r.reduce((a, x) => a + x.rightPlaces, 0),
    totalPlaces: r.reduce((a, x) => a + x.order.length, 0),
    points: r.reduce((a, x) => a + x.points, 0),
    timeouts: r.filter((x) => x.timedOut).length,
    medianRtMs: Math.round(median(r.filter((x) => !x.timedOut).map((x) => x.rtMs))),
  };
}

export const accuracy = (s: WordScaleSummary) => (s.totalPlaces ? round((s.rightPlaces / s.totalPlaces) * 100) : 0);
