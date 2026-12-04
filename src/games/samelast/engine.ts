import { median, round } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import type { SameLastSettings } from './settings';

/** Points for a right answer, before the streak multiplier. */
export const POINTS_PER_CORRECT = 10;
/** The streak multiplier goes up by one after every this many right answers in a row. */
export const STREAK_STEP = 5;
export const MAX_MULTIPLIER = 5;
/** Never more than this many "same" (or "different") answers in a row. */
export const MAX_RUN = 4;

export interface Answer {
  /** Was the symbol really the same as the one before? */
  same: boolean;
  /** What the player said. */
  said: boolean;
  correct: boolean;
  rtMs: number;
  /** Streak multiplier this answer was scored at (0 for a wrong answer). */
  multiplier: number;
  /** Points earned, multiplier included (0 for a wrong answer). */
  points: number;
}

export interface SameLastState {
  /** Symbol ids in order. symbols[answers.length + 1] is on screen; symbols[answers.length] is the one before it. */
  symbols: number[];
  answers: Answer[];
  symbolCount: number;
  matchPct: number;
}

/** Right answers in a row at the end of the list. */
export function currentStreak(answers: readonly Answer[]): number {
  let n = 0;
  for (let i = answers.length - 1; i >= 0 && answers[i].correct; i--) n++;
  return n;
}

/** Multiplier for the next right answer, given the streak before it: ×1 for the first 5, ×2 for the next 5 … up to ×5. */
export function multiplierFor(streakBefore: number): number {
  return Math.min(MAX_MULTIPLIER, 1 + Math.floor(Math.max(0, streakBefore) / STREAK_STEP));
}

/** How many symbols at the end were the same kind (repeat or change) as the last one. */
function trailingRun(symbols: readonly number[]): { same: boolean; length: number } | null {
  if (symbols.length < 2) return null;
  const kind = (i: number) => symbols[i] === symbols[i - 1];
  const last = kind(symbols.length - 1);
  let length = 0;
  for (let i = symbols.length - 1; i >= 1 && kind(i) === last; i--) length++;
  return { same: last, length };
}

/** Long-run share of repeats when each draw repeats with chance `p` and runs are capped at {@link MAX_RUN}. */
function cappedShare(p: number): number {
  // Runs of repeats and of changes alternate; each run's mean length is 1 + x + … + x^(MAX_RUN−1).
  const meanRun = (x: number) => (x >= 1 ? MAX_RUN : (1 - x ** MAX_RUN) / (1 - x));
  const same = meanRun(p);
  return same / (same + meanRun(1 - p));
}

const drawChanceCache = new Map<number, number>();

/**
 * The chance per draw that gives `matchPct` repeats overall once runs are capped (the cap alone
 * would pull 33% / 67% towards 50%). Found by bisection; cappedShare rises with p.
 */
export function drawChance(matchPct: number): number {
  const cached = drawChanceCache.get(matchPct);
  if (cached != null) return cached;
  const target = Math.min(1, Math.max(0, matchPct / 100));
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (cappedShare(mid) < target) lo = mid;
    else hi = mid;
  }
  const p = (lo + hi) / 2;
  drawChanceCache.set(matchPct, p);
  return p;
}

/**
 * The symbol after `symbols`: the same as the last one or a different one, so that about
 * `matchPct`% repeat overall. After {@link MAX_RUN} of one kind in a row, the other kind is forced.
 */
export function nextSymbol(symbols: readonly number[], symbolCount: number, matchPct: number, rng: Rng = Math.random): number {
  const prev = symbols[symbols.length - 1];
  if (prev == null) return randomInt(symbolCount, rng);
  const run = trailingRun(symbols);
  let same = rng() < drawChance(matchPct);
  if (run && run.length >= MAX_RUN) same = !run.same;
  if (same) return prev;
  const other = randomInt(symbolCount - 1, rng);
  return other >= prev ? other + 1 : other;
}

export function createGame(settings: SameLastSettings, rng: Rng = Math.random): SameLastState {
  const first = nextSymbol([], settings.symbols, settings.matchPct, rng);
  const symbols = [first, nextSymbol([first], settings.symbols, settings.matchPct, rng)];
  return { symbols, answers: [], symbolCount: settings.symbols, matchPct: settings.matchPct };
}

/** The symbol on screen and the one before it. */
export function currentPair(state: SameLastState): { prev: number; current: number } {
  const i = state.answers.length;
  return { prev: state.symbols[i], current: state.symbols[i + 1] };
}

/** Answers the symbol on screen ("same as the last one?") and draws the next one. */
export function answer(state: SameLastState, saidSame: boolean, rtMs: number, rng: Rng = Math.random): { state: SameLastState; answer: Answer } {
  const { prev, current } = currentPair(state);
  const same = prev === current;
  const correct = saidSame === same;
  const multiplier = correct ? multiplierFor(currentStreak(state.answers)) : 0;
  const a: Answer = {
    same,
    said: saidSame,
    correct,
    rtMs: Math.max(0, Math.round(rtMs)),
    multiplier,
    points: multiplier * POINTS_PER_CORRECT,
  };
  const symbols = [...state.symbols, nextSymbol(state.symbols, state.symbolCount, state.matchPct, rng)];
  return { state: { ...state, symbols, answers: [...state.answers, a] }, answer: a };
}

export interface SameLastSummary {
  answered: number;
  correct: number;
  wrong: number;
  accuracy: number;
  /** Right answers per minute, one decimal. */
  perMinute: number;
  /** Median time of right answers, ms (0 if none). */
  medianRtMs: number;
  bestStreak: number;
  /** Highest streak multiplier reached. */
  topMultiplier: number;
  /** Points from right answers, multipliers included. */
  points: number;
}

export function summarize(answers: readonly Answer[], durationSec: number): SameLastSummary {
  const right = answers.filter((a) => a.correct);
  let best = 0;
  let run = 0;
  for (const a of answers) {
    run = a.correct ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return {
    answered: answers.length,
    correct: right.length,
    wrong: answers.length - right.length,
    accuracy: answers.length ? round((right.length / answers.length) * 100) : 0,
    perMinute: durationSec > 0 ? round((right.length * 60) / durationSec, 1) : 0,
    medianRtMs: Math.round(median(right.map((a) => a.rtMs))),
    bestStreak: best,
    topMultiplier: right.reduce((m, a) => Math.max(m, a.multiplier), 0),
    points: right.reduce((sum, a) => sum + a.points, 0),
  };
}
