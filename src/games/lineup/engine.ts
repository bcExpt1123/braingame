import { median } from '../../core/trials/stats';
import { shuffle, type Rng } from '../../core/utils/random';
import type { LineUpSettings } from './settings';

/*
 * Each trial: two short vertical lines, one above the other. The lower one is shifted a little left or
 * right; say which way (Vernier acuity). The shift is measured in screen (device) pixels and drawn with
 * sub-pixel antialiasing, so it can go well below one pixel. A 3-down-1-up staircase sets it: three right
 * answers in a row make it smaller, a wrong one (or no answer) makes it bigger. It settles where you are
 * right about 79% of the time: that is your threshold.
 */

export type Side = 'left' | 'right';

/** The gap between the two lines varies per trial, in CSS px. */
export const GAPS = [4, 10, 18, 28] as const;
/** The pair is placed up to this far (CSS px) left or right of the middle, at a random sub-pixel spot. */
export const JITTER_PX = 40;
/** Blank before the lines: 400 ms plus up to 400 ms. */
export const READY_MIN_MS = 400;
export const READY_SPREAD_MS = 400;
/** With a display time, no answer this long after the lines appear is a timeout. */
export const RESPONSE_LIMIT_MS = 4000;

/** Shift limits and start, in screen pixels. */
export const START_OFFSET = 4;
export const MIN_OFFSET = 0.05;
export const MAX_OFFSET = 16;
/** Right answers in a row needed to make the shift smaller. */
export const DOWN_AFTER = 3;
export const DOWN_FACTOR = 0.8;
export const UP_FACTOR = 1.25;
/** The threshold is the geometric mean of the last few reversals, leaving out the first ones. */
export const THRESHOLD_REVERSALS = 6;
export const SKIP_REVERSALS = 2;

export interface Trial {
  side: Side;
  gap: number;
  /** Horizontal position of the pair from the middle, CSS px (fractional). */
  jitter: number;
  readyMs: number;
}

export type Result = 'correct' | 'wrong' | 'timeout';

export interface TrialRecord {
  side: Side;
  answer: Side | null;
  result: Result;
  /** Lines on → answer, ms; null for a timeout. */
  rtMs: number | null;
  /** The shift on this trial, screen pixels. */
  offset: number;
  gap: number;
}

export interface LineUpState {
  trials: Trial[];
  records: TrialRecord[];
  offset: number;
  streak: number;
  lastMove: -1 | 0 | 1;
  reversals: number[];
}

export function randomReady(rng: Rng = Math.random): number {
  return Math.round(READY_MIN_MS + rng() * READY_SPREAD_MS);
}

export function randomJitter(rng: Rng = Math.random): number {
  return (rng() * 2 - 1) * JITTER_PX;
}

/** Sides and gaps each come up equally often (as near as the count allows), in random order. */
export function buildTrials(settings: LineUpSettings, rng: Rng = Math.random): Trial[] {
  const n = settings.trials;
  const even = <T,>(items: readonly T[]) => shuffle(Array.from({ length: n }, (_, i) => items[i % items.length]), rng);
  const sides = even<Side>(['left', 'right']);
  const gaps = even(GAPS);
  return sides.map((side, i) => ({ side, gap: gaps[i], jitter: randomJitter(rng), readyMs: randomReady(rng) }));
}

export function createGame(settings: LineUpSettings, rng: Rng = Math.random): LineUpState {
  return { trials: buildTrials(settings, rng), records: [], offset: START_OFFSET, streak: 0, lastMove: 0, reversals: [] };
}

export function currentTrial(state: LineUpState): Trial | undefined {
  return state.trials[state.records.length];
}

export function isDone(state: LineUpState): boolean {
  return state.records.length >= state.trials.length;
}

const roundPx = (v: number) => Math.round(v * 1000) / 1000;

type Stair = Pick<LineUpState, 'offset' | 'streak' | 'lastMove' | 'reversals'>;

/** The staircase after one answer. */
export function nextStair(s: Stair, correct: boolean): Stair {
  let move: -1 | 0 | 1 = 0;
  let streak = s.streak;
  if (correct) {
    streak += 1;
    if (streak >= DOWN_AFTER) move = -1;
  } else {
    move = 1;
  }
  if (move === 0) return { ...s, streak };
  const offset = roundPx(Math.min(MAX_OFFSET, Math.max(MIN_OFFSET, s.offset * (move < 0 ? DOWN_FACTOR : UP_FACTOR))));
  const reversed = s.lastMove !== 0 && s.lastMove !== move;
  return { offset, streak: 0, lastMove: move, reversals: reversed ? [...s.reversals, s.offset] : s.reversals };
}

function record(state: LineUpState, answer: Side | null, rtMs: number | null) {
  const trial = currentTrial(state);
  if (!trial) throw new Error('No trial in progress');
  const result: Result = answer == null ? 'timeout' : answer === trial.side ? 'correct' : 'wrong';
  const rec: TrialRecord = { side: trial.side, answer, result, rtMs: rtMs == null ? null : Math.round(rtMs), offset: state.offset, gap: trial.gap };
  const next: LineUpState = { ...state, ...nextStair(state, result === 'correct'), records: [...state.records, rec] };
  return { state: next, record: rec, done: isDone(next) };
}

/** An answer `rtMs` after the lines appeared. */
export function answer(state: LineUpState, side: Side, rtMs: number) {
  return record(state, side, rtMs);
}

/** No answer within RESPONSE_LIMIT_MS (only with a display time). */
export function timeout(state: LineUpState) {
  return record(state, null, null);
}

/** Gives the current trial a new position and wait, so a replay after a pause is fresh. */
export function rerollTrial(state: LineUpState, rng: Rng = Math.random): LineUpState {
  const i = state.records.length;
  if (i >= state.trials.length) return state;
  const trials = state.trials.slice();
  trials[i] = { ...trials[i], jitter: randomJitter(rng), readyMs: randomReady(rng) };
  return { ...state, trials };
}

/** The shift threshold in screen pixels: geometric mean of the last reversals, or the current shift if there are none yet. */
export function threshold(state: Pick<LineUpState, 'offset' | 'reversals'>): number {
  const usable = state.reversals.length > SKIP_REVERSALS ? state.reversals.slice(SKIP_REVERSALS) : state.reversals;
  const last = usable.slice(-THRESHOLD_REVERSALS);
  if (!last.length) return state.offset;
  return Math.round(Math.exp(last.reduce((a, c) => a + Math.log(c), 0) / last.length) * 100) / 100;
}

/** A shift for display, e.g. 0.4 → "0.4 px", 0.125 → "0.13 px", 4 → "4 px". */
export function px(v: number): string {
  const r = v >= 1 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100;
  return `${r} px`;
}

export interface LineUpSummary {
  correct: number;
  wrong: number;
  timeouts: number;
  accuracy: number;
  medianRtMs: number;
  /** Threshold shift, screen px. */
  threshold: number;
  /** Smallest shift answered right, screen px (0 if none). */
  bestOffset: number;
  reversals: number;
}

export function summarize(state: LineUpState): LineUpSummary {
  const right = state.records.filter((r) => r.result === 'correct');
  return {
    correct: right.length,
    wrong: state.records.filter((r) => r.result === 'wrong').length,
    timeouts: state.records.filter((r) => r.result === 'timeout').length,
    accuracy: state.records.length ? Math.round((right.length / state.records.length) * 100) : 0,
    medianRtMs: Math.round(median(right.map((r) => r.rtMs ?? 0))),
    threshold: threshold(state),
    bestOffset: right.length ? Math.min(...right.map((r) => r.offset)) : 0,
    reversals: state.reversals.length,
  };
}
