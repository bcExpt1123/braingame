import { median, round } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import { drawChance, MAX_RUN } from '../samelast/engine';
import type { MatchBackSettings } from './settings';

export { MAX_RUN };

/** How far back each card is compared. */
export const BACK = 2;
/** Points for a right answer, before the streak multiplier. */
export const POINTS_PER_CORRECT = 10;
/** The streak multiplier goes up by one after every this many right answers in a row. */
export const STREAK_STEP = 5;
export const MAX_MULTIPLIER = 5;
/** Share of cards that match the one two back. */
export const MATCH_SHARE = 0.4;
/** Share of non-matching cards that repeat the card just before instead (a 1-back lure). */
export const LURE_SHARE = 0.3;
/**
 * Chance per eligible draw. A lure can't be drawn when the last two cards are the same (after a lure,
 * for one), which blocks about 30% of draws, so the chance is raised to land on {@link LURE_SHARE}.
 */
export const LURE_CHANCE = 0.43;

export interface Answer {
  /** Was the card really the same as the one two before? */
  match: boolean;
  /** A non-match that repeats the card just before it. */
  lure: boolean;
  said: boolean;
  correct: boolean;
  rtMs: number;
  /** Streak multiplier this answer was scored at (0 for a wrong answer). */
  multiplier: number;
  points: number;
}

export interface MatchBackState {
  /** Face ids in order. cards[answers.length + BACK] is the card being answered. */
  cards: number[];
  answers: Answer[];
  setSize: number;
}

export function currentStreak(answers: readonly { correct: boolean }[]): number {
  let n = 0;
  for (let i = answers.length - 1; i >= 0 && answers[i].correct; i--) n++;
  return n;
}

/** ×1 for the first 5 right answers in a row, ×2 for the next 5 … up to ×5. */
export function multiplierFor(streakBefore: number): number {
  return Math.min(MAX_MULTIPLIER, 1 + Math.floor(Math.max(0, streakBefore) / STREAK_STEP));
}

const isMatchAt = (cards: readonly number[], i: number) => i >= BACK && cards[i] === cards[i - BACK];

/** How many answerable cards at the end were the same kind (match or not) as the last one. */
function trailingRun(cards: readonly number[]): { match: boolean; length: number } | null {
  if (cards.length <= BACK) return null;
  const last = isMatchAt(cards, cards.length - 1);
  let length = 0;
  for (let i = cards.length - 1; i >= BACK && isMatchAt(cards, i) === last; i--) length++;
  return { match: last, length };
}

/** A face other than the ones given. */
function otherFace(setSize: number, not: readonly number[], rng: Rng): number {
  const pool: number[] = [];
  for (let f = 0; f < setSize; f++) if (!not.includes(f)) pool.push(f);
  return pool[randomInt(pool.length, rng)];
}

/**
 * The card after `cards`. The first two differ. After that, about {@link MATCH_SHARE} match the card
 * two back (never more than MAX_RUN of one kind in a row). Of the rest, about
 * {@link LURE_SHARE} repeat the card just before, so a player who only holds one card gets caught.
 */
export function nextCard(cards: readonly number[], setSize: number, rng: Rng = Math.random): number {
  const n = cards.length;
  if (n === 0) return randomInt(setSize, rng);
  if (n === 1) return otherFace(setSize, [cards[0]], rng);
  const twoBack = cards[n - BACK];
  const oneBack = cards[n - 1];
  const run = trailingRun(cards);
  // drawChance leans the per-card chance so the share comes out right once runs are capped.
  let match = rng() < drawChance(MATCH_SHARE * 100);
  if (run && run.length >= MAX_RUN) match = !run.match;
  if (match) return twoBack;
  if (oneBack !== twoBack && rng() < LURE_CHANCE) return oneBack;
  return otherFace(setSize, [twoBack, oneBack], rng);
}

export function createGame(settings: MatchBackSettings, rng: Rng = Math.random): MatchBackState {
  const cards: number[] = [];
  for (let i = 0; i <= BACK; i++) cards.push(nextCard(cards, settings.setSize, rng));
  return { cards, answers: [], setSize: settings.setSize };
}

/** Index of the card being answered. */
export const currentIndex = (state: MatchBackState) => state.answers.length + BACK;

/** Answers the card on screen ("same as two back?") and deals the next one. */
export function answer(state: MatchBackState, saidMatch: boolean, rtMs: number, rng: Rng = Math.random): { state: MatchBackState; answer: Answer } {
  const i = currentIndex(state);
  const match = isMatchAt(state.cards, i);
  const correct = saidMatch === match;
  const multiplier = correct ? multiplierFor(currentStreak(state.answers)) : 0;
  const a: Answer = {
    match,
    lure: !match && state.cards[i] === state.cards[i - 1],
    said: saidMatch,
    correct,
    rtMs: Math.max(0, Math.round(rtMs)),
    multiplier,
    points: multiplier * POINTS_PER_CORRECT,
  };
  const cards = [...state.cards, nextCard(state.cards, state.setSize, rng)];
  return { state: { ...state, cards, answers: [...state.answers, a] }, answer: a };
}

export interface MatchBackSummary {
  answered: number;
  correct: number;
  wrong: number;
  accuracy: number;
  perMinute: number;
  medianRtMs: number;
  /** Matches caught, of all matches. */
  hits: number;
  matches: number;
  /** "Match" answers on 1-back lures. */
  lureErrors: number;
  bestStreak: number;
  topMultiplier: number;
  points: number;
}

export function summarize(answers: readonly Answer[], durationSec: number): MatchBackSummary {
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
    hits: answers.filter((a) => a.match && a.correct).length,
    matches: answers.filter((a) => a.match).length,
    lureErrors: answers.filter((a) => a.lure && !a.correct).length,
    bestStreak: best,
    topMultiplier: right.reduce((m, a) => Math.max(m, a.multiplier), 0),
    points: right.reduce((sum, a) => sum + a.points, 0),
  };
}
