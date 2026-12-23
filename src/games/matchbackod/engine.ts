import { median, round } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import { currentStreak, multiplierFor } from '../matchback/engine';
import type { CardFace } from './cards';
import type { MatchBackOverdriveSettings } from './settings';

export { currentStreak, MAX_MULTIPLIER, multiplierFor, STREAK_STEP } from '../matchback/engine';

/** How the card compares with the one two before it. */
export type Kind = 'picture' | 'color' | 'both' | 'neither';
export const KINDS: readonly Kind[] = ['picture', 'color', 'both', 'neither'];

export const BACK = 2;
export const POINTS_PER_CORRECT = 15;
/** Never more than this many of one kind in a row. */
export const MAX_RUN = 3;
/**
 * Chance that a feature free to differ from two back copies the card just before instead (when that
 * differs from two back): a lure for a player who only holds the last card.
 */
export const LURE_CHANCE = 0.4;

export interface Answer {
  kind: Kind;
  /** Some feature that differs from two back was copied from the card just before. */
  lure: boolean;
  said: Kind;
  correct: boolean;
  rtMs: number;
  multiplier: number;
  points: number;
}

export interface OverdriveState {
  /** Cards in order. cards[answers.length + BACK] is the card being answered. */
  cards: CardFace[];
  answers: Answer[];
  pictures: number;
  colors: number;
}

export function kindAt(cards: readonly CardFace[], i: number): Kind {
  const a = cards[i];
  const b = cards[i - BACK];
  const p = a.picture === b.picture;
  const c = a.color === b.color;
  return p && c ? 'both' : p ? 'picture' : c ? 'color' : 'neither';
}

/** True when a feature that differs from two back is the same as the card just before. */
export function isLure(cards: readonly CardFace[], i: number): boolean {
  const a = cards[i];
  const two = cards[i - BACK];
  const one = cards[i - 1];
  return (a.picture !== two.picture && a.picture === one.picture) || (a.color !== two.color && a.color === one.color);
}

function other(count: number, not: readonly number[], rng: Rng): number {
  const pool: number[] = [];
  for (let x = 0; x < count; x++) if (!not.includes(x)) pool.push(x);
  return pool[randomInt(pool.length, rng)];
}

/** A value other than two back's: often the one just before (when that differs), else a fresh one. */
function freeValue(count: number, twoBack: number, oneBack: number, rng: Rng): number {
  if (oneBack !== twoBack && rng() < LURE_CHANCE) return oneBack;
  return other(count, [twoBack, oneBack], rng);
}

/**
 * The card after `cards`. The first two differ in both features. After that each kind gets a quarter
 * of the draws, never more than {@link MAX_RUN} of one kind in a row.
 */
export function nextCard(cards: readonly CardFace[], pictures: number, colors: number, rng: Rng = Math.random): CardFace {
  const n = cards.length;
  if (n === 0) return { picture: randomInt(pictures, rng), color: randomInt(colors, rng) };
  if (n === 1) return { picture: other(pictures, [cards[0].picture], rng), color: other(colors, [cards[0].color], rng) };
  let options = [...KINDS];
  if (n - BACK >= MAX_RUN) {
    const last = kindAt(cards, n - 1);
    let run = 0;
    for (let i = n - 1; i >= BACK && kindAt(cards, i) === last; i--) run++;
    if (run >= MAX_RUN) options = options.filter((k) => k !== last);
  }
  const kind = options[randomInt(options.length, rng)];
  const two = cards[n - BACK];
  const one = cards[n - 1];
  return {
    picture: kind === 'picture' || kind === 'both' ? two.picture : freeValue(pictures, two.picture, one.picture, rng),
    color: kind === 'color' || kind === 'both' ? two.color : freeValue(colors, two.color, one.color, rng),
  };
}

export function createGame(settings: MatchBackOverdriveSettings, rng: Rng = Math.random): OverdriveState {
  const cards: CardFace[] = [];
  for (let i = 0; i <= BACK; i++) cards.push(nextCard(cards, settings.pictures, settings.colors, rng));
  return { cards, answers: [], pictures: settings.pictures, colors: settings.colors };
}

export const currentIndex = (state: OverdriveState) => state.answers.length + BACK;

export function answer(state: OverdriveState, said: Kind, rtMs: number, rng: Rng = Math.random): { state: OverdriveState; answer: Answer } {
  const i = currentIndex(state);
  const kind = kindAt(state.cards, i);
  const correct = said === kind;
  const multiplier = correct ? multiplierFor(currentStreak(state.answers)) : 0;
  const a: Answer = { kind, lure: isLure(state.cards, i), said, correct, rtMs: Math.max(0, Math.round(rtMs)), multiplier, points: multiplier * POINTS_PER_CORRECT };
  const cards = [...state.cards, nextCard(state.cards, state.pictures, state.colors, rng)];
  return { state: { ...state, cards, answers: [...state.answers, a] }, answer: a };
}

export interface OverdriveSummary {
  answered: number;
  correct: number;
  wrong: number;
  accuracy: number;
  perMinute: number;
  medianRtMs: number;
  bestStreak: number;
  topMultiplier: number;
  points: number;
  byKind: Record<Kind, { right: number; total: number }>;
  /** Wrong answers on cards where a feature was copied from the card just before. */
  lureErrors: number;
}

export function summarize(answers: readonly Answer[], durationSec: number): OverdriveSummary {
  const right = answers.filter((a) => a.correct);
  let best = 0;
  let run = 0;
  for (const a of answers) {
    run = a.correct ? run + 1 : 0;
    best = Math.max(best, run);
  }
  const byKind = Object.fromEntries(KINDS.map((k) => [k, { right: 0, total: 0 }])) as Record<Kind, { right: number; total: number }>;
  for (const a of answers) {
    byKind[a.kind].total++;
    if (a.correct) byKind[a.kind].right++;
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
    points: right.reduce((s, a) => s + a.points, 0),
    byKind,
    lureErrors: answers.filter((a) => a.lure && !a.correct).length,
  };
}
