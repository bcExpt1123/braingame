import { median, round } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import { multiplierFor } from '../samelast/engine';
import type { SameLastOverdriveSettings } from './settings';

export { MAX_MULTIPLIER, multiplierFor, STREAK_STEP } from '../samelast/engine';

/** What the symbol on screen is: the same as the last one, the same as the one before that, or neither. */
export type Kind = 'last' | 'before' | 'neither';
export const KINDS: readonly Kind[] = ['last', 'before', 'neither'];

/** Points for a right answer, before the streak multiplier. */
export const POINTS_PER_CORRECT = 15;
/** Never more than this many of one kind in a row. */
export const MAX_RUN = 3;
/** The first symbols are only shown: answering starts once there is a symbol two back. */
export const INTRO_COUNT = 2;
/**
 * Draw weights ("last" weighs 1). "Before" can't follow a "last", so it is drawn more often when it
 * can be; found by simulation so each kind ends up near a third.
 */
export const BEFORE_WEIGHT = 2;
export const NEITHER_WEIGHT = 0.8;

export interface Answer {
  kind: Kind;
  /** What the player said, or null when time ran out. */
  said: Kind | null;
  correct: boolean;
  rtMs: number;
  /** Streak multiplier this answer was scored at (0 for a wrong answer or a miss). */
  multiplier: number;
  points: number;
}

export interface OverdriveState {
  /** Symbol ids in order. symbols[answers.length + INTRO_COUNT] is the one on screen. */
  symbols: number[];
  answers: Answer[];
  symbolCount: number;
}

/**
 * The kind of symbols[i]. When the last two were the same, a third one matches both;
 * that counts as "last", the nearer one.
 */
export function kindAt(symbols: readonly number[], i: number): Kind {
  if (i >= 1 && symbols[i] === symbols[i - 1]) return 'last';
  if (i >= 2 && symbols[i] === symbols[i - 2]) return 'before';
  return 'neither';
}

/** Kinds of the answerable symbols so far, in order. */
export function kinds(symbols: readonly number[]): Kind[] {
  const out: Kind[] = [];
  for (let i = INTRO_COUNT; i < symbols.length; i++) out.push(kindAt(symbols, i));
  return out;
}

/**
 * The symbol after `symbols`. Once two are out, each kind ends up with about a third of the draws; after
 * {@link MAX_RUN} of one kind in a row that kind is left out. When the last two are the same,
 * "before" can't happen (it would match the last one too), so the draw is between the other two.
 */
export function nextSymbol(symbols: readonly number[], symbolCount: number, rng: Rng = Math.random): number {
  const n = symbols.length;
  const p1 = symbols[n - 1];
  const p2 = symbols[n - 2];
  if (n < INTRO_COUNT) {
    // The intro symbols differ from each other, so the first answer can be any kind.
    if (p1 == null) return randomInt(symbolCount, rng);
    const o = randomInt(symbolCount - 1, rng);
    return o >= p1 ? o + 1 : o;
  }
  let options: Kind[] = p1 === p2 ? ['last', 'neither'] : [...KINDS];
  const past: Kind[] = [];
  for (let i = Math.max(INTRO_COUNT, n - MAX_RUN); i < n; i++) past.push(kindAt(symbols, i));
  const lastKind = past[past.length - 1];
  if (lastKind && past.length === MAX_RUN && past.every((k) => k === lastKind) && options.length > 1) {
    options = options.filter((k) => k !== lastKind);
  }
  const weights = options.map((k) => (k === 'before' ? BEFORE_WEIGHT : k === 'neither' && p1 !== p2 ? NEITHER_WEIGHT : 1));
  let x = rng() * weights.reduce((a, b) => a + b, 0);
  let kind = options[options.length - 1];
  for (let i = 0; i < options.length; i++) {
    x -= weights[i];
    if (x < 0) {
      kind = options[i];
      break;
    }
  }
  if (kind === 'last') return p1;
  if (kind === 'before') return p2;
  const others: number[] = [];
  for (let s = 0; s < symbolCount; s++) if (s !== p1 && s !== p2) others.push(s);
  return others[randomInt(others.length, rng)];
}

export function createGame(settings: SameLastOverdriveSettings, rng: Rng = Math.random): OverdriveState {
  const symbols: number[] = [];
  while (symbols.length <= INTRO_COUNT) symbols.push(nextSymbol(symbols, settings.symbols, rng));
  return { symbols, answers: [], symbolCount: settings.symbols };
}

/** Index of the symbol on screen. */
export const currentIndex = (state: OverdriveState) => state.answers.length + INTRO_COUNT;

/** Right answers in a row at the end of the list. */
export function currentStreak(answers: readonly Answer[]): number {
  let n = 0;
  for (let i = answers.length - 1; i >= 0 && answers[i].correct; i--) n++;
  return n;
}

/** Answers the symbol on screen (null: time ran out) and draws the next one. */
export function answer(state: OverdriveState, said: Kind | null, rtMs: number, rng: Rng = Math.random): { state: OverdriveState; answer: Answer } {
  const kind = kindAt(state.symbols, currentIndex(state));
  const correct = said === kind;
  const multiplier = correct ? multiplierFor(currentStreak(state.answers)) : 0;
  const a: Answer = { kind, said, correct, rtMs: Math.max(0, Math.round(rtMs)), multiplier, points: multiplier * POINTS_PER_CORRECT };
  const symbols = [...state.symbols, nextSymbol(state.symbols, state.symbolCount, rng)];
  return { state: { ...state, symbols, answers: [...state.answers, a] }, answer: a };
}

export interface OverdriveSummary {
  answered: number;
  correct: number;
  wrong: number;
  missed: number;
  accuracy: number;
  perMinute: number;
  medianRtMs: number;
  bestStreak: number;
  topMultiplier: number;
  points: number;
  /** Right answers out of shown, per kind. */
  byKind: Record<Kind, { right: number; total: number }>;
}

export function summarize(answers: readonly Answer[], durationSec: number): OverdriveSummary {
  const right = answers.filter((a) => a.correct);
  let best = 0;
  let run = 0;
  for (const a of answers) {
    run = a.correct ? run + 1 : 0;
    best = Math.max(best, run);
  }
  const byKind = { last: { right: 0, total: 0 }, before: { right: 0, total: 0 }, neither: { right: 0, total: 0 } };
  for (const a of answers) {
    byKind[a.kind].total++;
    if (a.correct) byKind[a.kind].right++;
  }
  const missed = answers.filter((a) => a.said == null).length;
  return {
    answered: answers.length,
    correct: right.length,
    wrong: answers.length - right.length - missed,
    missed,
    accuracy: answers.length ? round((right.length / answers.length) * 100) : 0,
    perMinute: durationSec > 0 ? round((right.length * 60) / durationSec, 1) : 0,
    medianRtMs: Math.round(median(right.map((a) => a.rtMs))),
    bestStreak: best,
    topMultiplier: right.reduce((m, a) => Math.max(m, a.multiplier), 0),
    points: right.reduce((sum, a) => sum + a.points, 0),
    byKind,
  };
}
