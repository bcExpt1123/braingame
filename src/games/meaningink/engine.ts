import { median, round } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import { multiplierFor, POINTS_PER_CORRECT } from '../samelast/engine';
import { COLORS, type ColorId } from '../stroop/engine';
import type { MeaningInkSettings } from './settings';

export { multiplierFor, MAX_MULTIPLIER, POINTS_PER_CORRECT, STREAK_STEP } from '../samelast/engine';
export { colorLabel, type ColorId } from '../stroop/engine';

/** Never more than this many "yes" (or "no") cards in a row. */
export const MAX_RUN = 4;

/**
 * One card: a word on the left (plain ink) and a word on the right printed in a color.
 * The question: does the left word's meaning match the right word's ink?
 */
export interface Trial {
  /** Meaning of the left word. */
  left: ColorId;
  /** Text of the right word: the distractor. */
  word: ColorId;
  /** Ink of the right word. */
  ink: ColorId;
}

export const isMatch = (t: Trial) => t.left === t.ink;
/** The right word names a different color than the ink it is printed in. */
export const isConflict = (t: Trial) => t.word !== t.ink;

export interface Answer {
  match: boolean;
  conflict: boolean;
  said: boolean;
  correct: boolean;
  rtMs: number;
  /** Streak multiplier this answer was scored at (0 for a wrong answer). */
  multiplier: number;
  points: number;
}

export interface MeaningInkState {
  palette: ColorId[];
  conflictPct: number;
  /** trials[answers.length] is on screen. */
  trials: Trial[];
  answers: Answer[];
}

/** Right answers in a row at the end of the list. */
export function currentStreak(answers: readonly { correct: boolean }[]): number {
  let n = 0;
  for (let i = answers.length - 1; i >= 0 && answers[i].correct; i--) n++;
  return n;
}

export function paletteFor(colors: number): ColorId[] {
  return COLORS.slice(0, colors).map((c) => c.id);
}

/** A color from the palette other than the ones given. */
function other(palette: readonly ColorId[], not: readonly ColorId[], rng: Rng): ColorId {
  const pool = palette.filter((c) => !not.includes(c));
  return pool[randomInt(pool.length, rng)];
}

/** How many trials at the end gave the same answer as the last one. */
function trailingRun(trials: readonly Trial[]): { match: boolean; length: number } | null {
  if (trials.length === 0) return null;
  const last = isMatch(trials[trials.length - 1]);
  let length = 0;
  for (let i = trials.length - 1; i >= 0 && isMatch(trials[i]) === last; i--) length++;
  return { match: last, length };
}

/**
 * The next card. Yes and no are equally likely (never more than {@link MAX_RUN} of one in a row).
 * With chance `conflictPct`, the right word names a color other than its ink. On a "no" card
 * with conflict, half the time the right word is the left word itself: the meaning matches,
 * the ink doesn't, which is the hardest card to hold back on.
 */
export function nextTrial(trials: readonly Trial[], palette: readonly ColorId[], conflictPct: number, rng: Rng = Math.random): Trial {
  const run = trailingRun(trials);
  let match = rng() < 0.5;
  if (run && run.length >= MAX_RUN) match = !run.match;
  const conflict = rng() * 100 < conflictPct;
  const left = palette[randomInt(palette.length, rng)];
  if (match) {
    const ink = left;
    return { left, ink, word: conflict ? other(palette, [ink], rng) : ink };
  }
  const ink = other(palette, [left], rng);
  if (!conflict) return { left, ink, word: ink };
  const word = rng() < 0.5 ? left : other(palette, [left, ink], rng);
  return { left, ink, word };
}

export function createGame(settings: MeaningInkSettings, rng: Rng = Math.random): MeaningInkState {
  const palette = paletteFor(settings.colors);
  return { palette, conflictPct: settings.conflictPct, trials: [nextTrial([], palette, settings.conflictPct, rng)], answers: [] };
}

export function currentTrial(state: MeaningInkState): Trial {
  return state.trials[state.answers.length];
}

/** Answers the card on screen ("does the meaning match the ink?") and draws the next one. */
export function answer(state: MeaningInkState, saidYes: boolean, rtMs: number, rng: Rng = Math.random): { state: MeaningInkState; answer: Answer } {
  const t = currentTrial(state);
  const match = isMatch(t);
  const correct = saidYes === match;
  const multiplier = correct ? multiplierFor(currentStreak(state.answers)) : 0;
  const a: Answer = {
    match,
    conflict: isConflict(t),
    said: saidYes,
    correct,
    rtMs: Math.max(0, Math.round(rtMs)),
    multiplier,
    points: multiplier * POINTS_PER_CORRECT,
  };
  const trials = [...state.trials, nextTrial(state.trials, state.palette, state.conflictPct, rng)];
  return { state: { ...state, trials, answers: [...state.answers, a] }, answer: a };
}

export interface MeaningInkSummary {
  answered: number;
  correct: number;
  wrong: number;
  accuracy: number;
  perMinute: number;
  medianRtMs: number;
  /** Median right-answer time on conflict cards minus on plain cards, ms (null without both). */
  conflictCostMs: number | null;
  /** Accuracy on conflict cards, percent (null if none). */
  conflictAccuracy: number | null;
  bestStreak: number;
  topMultiplier: number;
  points: number;
}

export function summarize(answers: readonly Answer[], durationSec: number): MeaningInkSummary {
  const right = answers.filter((a) => a.correct);
  let best = 0;
  let run = 0;
  for (const a of answers) {
    run = a.correct ? run + 1 : 0;
    best = Math.max(best, run);
  }
  const rightConflict = right.filter((a) => a.conflict).map((a) => a.rtMs);
  const rightPlain = right.filter((a) => !a.conflict).map((a) => a.rtMs);
  const conflicts = answers.filter((a) => a.conflict);
  return {
    answered: answers.length,
    correct: right.length,
    wrong: answers.length - right.length,
    accuracy: answers.length ? round((right.length / answers.length) * 100) : 0,
    perMinute: durationSec > 0 ? round((right.length * 60) / durationSec, 1) : 0,
    medianRtMs: Math.round(median(right.map((a) => a.rtMs))),
    conflictCostMs: rightConflict.length && rightPlain.length ? Math.round(median(rightConflict) - median(rightPlain)) : null,
    conflictAccuracy: conflicts.length ? round((conflicts.filter((a) => a.correct).length / conflicts.length) * 100) : null,
    bestStreak: best,
    topMultiplier: right.reduce((m, a) => Math.max(m, a.multiplier), 0),
    points: right.reduce((sum, a) => sum + a.points, 0),
  };
}
