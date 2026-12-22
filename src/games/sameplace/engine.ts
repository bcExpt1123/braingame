import { median, round } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import { multiplierFor, nextSymbol, POINTS_PER_CORRECT } from '../samelast/engine';
import { SAME_PLACE_PCT, SAME_SHAPE_PCT, type SamePlaceSettings } from './settings';

/** How many different shapes there are (see samelast/symbols). */
export const SHAPE_COUNT = 6;

export interface Item {
  /** Square on the grid, row by row from the top left. */
  place: number;
  /** Shape id: a distractor, it never matters for the answer. */
  shape: number;
}

export interface Answer {
  /** Was it really in the same spot as the one before? */
  same: boolean;
  said: boolean;
  correct: boolean;
  /** The shape said one thing and the place the other (same shape elsewhere, or a new shape in the same spot). */
  conflict: boolean;
  rtMs: number;
  /** Streak multiplier this answer was scored at (0 for a wrong answer). */
  multiplier: number;
  /** Points earned, multiplier included. */
  points: number;
}

export interface SamePlaceState {
  /** items[answers.length + 1] is up now; items[answers.length] is the one before it. */
  items: Item[];
  answers: Answer[];
  settings: SamePlaceSettings;
}

/** Right answers in a row at the end of the list. */
export function currentStreak(answers: readonly Answer[]): number {
  let n = 0;
  for (let i = answers.length - 1; i >= 0 && answers[i].correct; i--) n++;
  return n;
}

/**
 * The next flash. The place repeats about half the time, never more than 4 of one kind in a row (the same
 * draw as Same as Last?). The shape is drawn on its own, so it says nothing about the place.
 */
export function nextItem(items: readonly Item[], settings: SamePlaceSettings, rng: Rng = Math.random): Item {
  const place = nextSymbol(items.map((i) => i.place), settings.grid * settings.grid, SAME_PLACE_PCT, rng);
  if (!settings.distractors) return { place, shape: 0 };
  const last = items[items.length - 1];
  if (!last) return { place, shape: randomInt(SHAPE_COUNT, rng) };
  if (rng() * 100 < SAME_SHAPE_PCT) return { place, shape: last.shape };
  return { place, shape: (last.shape + 1 + randomInt(SHAPE_COUNT - 1, rng)) % SHAPE_COUNT };
}

export function createGame(settings: SamePlaceSettings, rng: Rng = Math.random): SamePlaceState {
  const first = nextItem([], settings, rng);
  return { items: [first, nextItem([first], settings, rng)], answers: [], settings };
}

/** The item up now and the one before it. */
export function currentPair(state: SamePlaceState): { prev: Item; current: Item } {
  const i = state.answers.length;
  return { prev: state.items[i], current: state.items[i + 1] };
}

/** Answers "same spot as the last one?" for the current item and draws the next one. */
export function answer(state: SamePlaceState, saidSame: boolean, rtMs: number, rng: Rng = Math.random): { state: SamePlaceState; answer: Answer } {
  const { prev, current } = currentPair(state);
  const same = prev.place === current.place;
  const correct = saidSame === same;
  const multiplier = correct ? multiplierFor(currentStreak(state.answers)) : 0;
  const a: Answer = {
    same,
    said: saidSame,
    correct,
    conflict: state.settings.distractors && same !== (prev.shape === current.shape),
    rtMs: Math.max(0, Math.round(rtMs)),
    multiplier,
    points: multiplier * POINTS_PER_CORRECT,
  };
  return { state: { ...state, items: [...state.items, nextItem(state.items, state.settings, rng)], answers: [...state.answers, a] }, answer: a };
}

/** "Row 1, column 3": where a square is, for the log and screen readers. */
export function placeName(place: number, grid: number): string {
  return `row ${Math.floor(place / grid) + 1}, column ${(place % grid) + 1}`;
}

export interface SamePlaceSummary {
  answered: number;
  correct: number;
  wrong: number;
  accuracy: number;
  perMinute: number;
  medianRtMs: number;
  bestStreak: number;
  topMultiplier: number;
  /** Points from right answers, multipliers included. */
  points: number;
  /** Median right-answer time when the shape disagreed with the place, and when it agreed (0 if none). */
  conflictMs: number;
  agreeMs: number;
}

export function summarize(answers: readonly Answer[], durationSec: number): SamePlaceSummary {
  const right = answers.filter((a) => a.correct);
  let best = 0;
  let run = 0;
  for (const a of answers) {
    run = a.correct ? run + 1 : 0;
    best = Math.max(best, run);
  }
  const mid = (list: readonly Answer[]) => Math.round(median(list.map((a) => a.rtMs)));
  return {
    answered: answers.length,
    correct: right.length,
    wrong: answers.length - right.length,
    accuracy: answers.length ? round((right.length / answers.length) * 100) : 0,
    perMinute: durationSec > 0 ? round((right.length * 60) / durationSec, 1) : 0,
    medianRtMs: mid(right),
    bestStreak: best,
    topMultiplier: right.reduce((m, a) => Math.max(m, a.multiplier), 0),
    points: right.reduce((sum, a) => sum + a.points, 0),
    conflictMs: mid(right.filter((a) => a.conflict)),
    agreeMs: mid(right.filter((a) => !a.conflict)),
  };
}
