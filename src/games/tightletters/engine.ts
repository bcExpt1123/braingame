import { median } from '../../core/trials/stats';
import { shuffle, type Rng } from '../../core/utils/random';
import { pickLetters } from '../ringreader/letters';
import type { SideMode, TightLettersSettings } from './settings';

/*
 * Each trial: three letters in a row flash for 150 ms off to one side of the dot; name the middle one.
 * The distance from the dot stays fixed and the spacing between the letters shrinks as you improve. Each
 * side has its own 2-down-1-up staircase, so the end can show the tightest spacing read on each side.
 */

export type Side = 'left' | 'right';

/** Centre-to-centre spacing of the letters, in letter widths (1 is ordinary monospace text). */
export const SPACINGS = [3, 2.5, 2.1, 1.8, 1.55, 1.35, 1.2, 1.1, 1, 0.92] as const;
export const MAX_LEVEL = SPACINGS.length - 1;
/** Width of a letter as a share of its height in the monospace font used. */
export const LETTER_WIDTH = 0.6;
export const CHOICES = 6;
export const FIXATION_MIN_MS = 700;
export const FIXATION_SPREAD_MS = 400;
/** In "both", never more than this many trials in a row on one side. */
export const MAX_RUN = 3;

/**
 * Sides for the whole game. One side: all on it. Both: half on each (the odd one random), shuffled,
 * with no long runs, so looking ahead to one side doesn't pay.
 */
export function buildSides(mode: SideMode, trials: number, rng: Rng = Math.random): Side[] {
  if (mode !== 'both') return Array<Side>(trials).fill(mode);
  const lefts = Math.floor(trials / 2) + (trials % 2 && rng() < 0.5 ? 1 : 0);
  for (let attempt = 0; attempt < 200; attempt++) {
    const list = shuffle([...Array<Side>(lefts).fill('left'), ...Array<Side>(trials - lefts).fill('right')], rng);
    if (longestRun(list) <= MAX_RUN) return list;
  }
  // Fall back to alternating pairs, which always meets the rule.
  return Array.from({ length: trials }, (_, i) => (Math.floor(i / 2) % 2 ? 'right' : 'left'));
}

export function longestRun(list: readonly Side[]): number {
  let best = 0;
  let run = 0;
  list.forEach((s, i) => {
    run = i > 0 && list[i - 1] === s ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

export interface Trial {
  side: Side;
  /** Left to right as shown; the middle one is the answer. */
  letters: [string, string, string];
  choices: string[];
  fixationMs: number;
}

export function dealTrial(side: Side, rng: Rng = Math.random): Trial {
  const letters = pickLetters(3, rng) as [string, string, string];
  const fillers = pickLetters(CHOICES - 3, rng, letters);
  return { side, letters, choices: shuffle([...letters, ...fillers], rng), fixationMs: Math.round(FIXATION_MIN_MS + rng() * FIXATION_SPREAD_MS) };
}

/** Where the three letters sit, as shares of the half width from the dot (negative is left). */
export function letterXs(side: Side, distance: number, spacing: number, letterHeightPx: number, halfPx: number): [number, number, number] {
  const c = (side === 'left' ? -1 : 1) * distance;
  const step = (spacing * LETTER_WIDTH * letterHeightPx) / Math.max(1, halfPx);
  return [c - step, c, c + step];
}

/* ---------- staircases ---------- */

export interface Stair {
  level: number;
  streak: number;
}

/** Two right in a row: tighter. A miss: looser. */
export function nextLevel(s: Stair, correct: boolean): Stair {
  if (!correct) return { level: Math.max(0, s.level - 1), streak: 0 };
  if (s.streak + 1 >= 2) return { level: Math.min(MAX_LEVEL, s.level + 1), streak: 0 };
  return { level: s.level, streak: s.streak + 1 };
}

export interface TrialRecord {
  side: Side;
  level: number;
  spacing: number;
  target: string;
  answer: string;
  correct: boolean;
  /** True when the answer was one of the outer letters. */
  flanker: boolean;
  rtMs: number;
}

export interface TightState {
  sides: Side[];
  stairs: Record<Side, Stair>;
  records: TrialRecord[];
}

export function createState(s: TightLettersSettings, rng: Rng = Math.random): TightState {
  return { sides: buildSides(s.side, s.trials, rng), stairs: { left: { level: s.startSpacing, streak: 0 }, right: { level: s.startSpacing, streak: 0 } }, records: [] };
}

export const currentSide = (s: TightState): Side | undefined => s.sides[s.records.length];

export function recordAnswer(state: TightState, trial: Trial, answer: string, rtMs: number): { state: TightState; record: TrialRecord; done: boolean } {
  const stair = state.stairs[trial.side];
  const target = trial.letters[1];
  const a = answer.toUpperCase();
  const correct = a === target;
  const record: TrialRecord = { side: trial.side, level: stair.level, spacing: SPACINGS[stair.level], target, answer: a, correct, flanker: a === trial.letters[0] || a === trial.letters[2], rtMs: Math.round(rtMs) };
  const next: TightState = { ...state, stairs: { ...state.stairs, [trial.side]: nextLevel(stair, correct) }, records: [...state.records, record] };
  return { state: next, record, done: next.records.length >= next.sides.length };
}

/* ---------- results ---------- */

/** Points for a right letter: 10 + 20 × (3 − spacing): 10 at 3 letter widths, 52 at 0.92. */
export const pointsFor = (spacing: number) => Math.round(10 + 20 * (3 - spacing));

export const RELIABLE_TRIES = 2;
export const RELIABLE_SHARE = 2 / 3;

/** Tightest level read reliably on each side (at least 2 tries there, two thirds right), or null. */
export function tightestBySide(records: TrialRecord[]): Record<Side, number | null> {
  const out: Record<Side, number | null> = { left: null, right: null };
  for (const side of ['left', 'right'] as const) {
    const by = new Map<number, { n: number; right: number }>();
    for (const r of records) {
      if (r.side !== side) continue;
      const e = by.get(r.level) ?? { n: 0, right: 0 };
      e.n++;
      if (r.correct) e.right++;
      by.set(r.level, e);
    }
    for (const [level, e] of by) if (e.n >= RELIABLE_TRIES && e.right / e.n >= RELIABLE_SHARE && (out[side] == null || level > out[side]!)) out[side] = level;
  }
  return out;
}

export interface TightSummary {
  correct: number;
  wrong: number;
  /** Wrong answers that named an outer letter: the crowding the game trains against. */
  flankerErrors: number;
  accuracy: number;
  correctPoints: number;
  medianRtMs: number;
  tightest: Record<Side, number | null>;
}

export function summarize(state: TightState): TightSummary {
  const right = state.records.filter((r) => r.correct);
  return {
    correct: right.length,
    wrong: state.records.length - right.length,
    flankerErrors: state.records.filter((r) => r.flanker).length,
    accuracy: state.records.length ? Math.round((right.length / state.records.length) * 100) : 0,
    correctPoints: right.reduce((a, r) => a + pointsFor(r.spacing), 0),
    medianRtMs: right.length ? Math.round(median(right.map((r) => r.rtMs))) : 0,
    tightest: tightestBySide(state.records),
  };
}

export const spacingLabel = (level: number) => `${SPACINGS[Math.max(0, Math.min(MAX_LEVEL, level))]}×`;
