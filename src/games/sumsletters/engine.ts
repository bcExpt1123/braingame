import { round } from '../../core/trials/stats';
import { pickUnique, randomInt, type Rng } from '../../core/utils/random';
import type { SumLevel } from './settings';

/**
 * Letters to remember: easy to tell apart when heard or seen, no vowels (so they don't make words)
 * and none of the shell's shortcut keys (N, P, S, X).
 */
export const LETTERS = ['D', 'F', 'G', 'H', 'J', 'K', 'L', 'M', 'Q', 'R', 'T', 'Y'] as const;
export const MIN_SIZE = 2;
export const MAX_SIZE = 9;
/** Share of sums right from which letters count in full. */
export const SUM_TARGET = 0.85;

export interface Sum {
  text: string;
  /** Is the answer shown the true one? */
  correct: boolean;
}

const pickOp = (rng: Rng) => (rng() < 0.5 ? '+' : '−');

/**
 * A sum to check, true half the time. A false one is off by a small, believable amount
 * (1, 2 or 10, never below 0), so it can't be spotted without working it out.
 */
export function makeSum(level: SumLevel, rng: Rng = Math.random): Sum {
  let text: string;
  let value: number;
  if (level === 'easy') {
    const a = 1 + randomInt(9, rng);
    const b = 1 + randomInt(9, rng);
    const op = pickOp(rng);
    const [x, y] = op === '−' && b > a ? [b, a] : [a, b];
    value = op === '+' ? x + y : x - y;
    text = `${x} ${op} ${y}`;
  } else if (level === 'medium') {
    const a = 11 + randomInt(39, rng);
    const b = 2 + randomInt(8, rng);
    const op = pickOp(rng);
    value = op === '+' ? a + b : a - b;
    text = `${a} ${op} ${b}`;
  } else {
    const a = 2 + randomInt(8, rng);
    const b = 2 + randomInt(8, rng);
    const c = 1 + randomInt(9, rng);
    // Never below 0: a small product takes away less than it has.
    const op = c >= a * b ? '+' : pickOp(rng);
    value = op === '+' ? a * b + c : a * b - c;
    text = `${a} × ${b} ${op} ${c}`;
  }
  const correct = rng() < 0.5;
  let shown = value;
  if (!correct) {
    const offsets = level === 'easy' ? [1, 2] : [1, 2, 10];
    const options = offsets.flatMap((o) => [value + o, value - o]).filter((v) => v >= 0);
    shown = options[randomInt(options.length, rng)];
  }
  return { text: `${text} = ${shown}`, correct };
}

export interface SetPlan {
  size: number;
  letters: string[];
  sums: Sum[];
}

export function dealSet(size: number, level: SumLevel, rng: Rng = Math.random): SetPlan {
  return { size, letters: pickUnique(LETTERS, size, rng), sums: Array.from({ length: size }, () => makeSum(level, rng)) };
}

/** Letters recalled in their right spot (null: left blank). */
export function rightSpots(letters: readonly string[], recalled: readonly (string | null)[]): number {
  return letters.reduce((n, l, i) => n + (recalled[i] === l ? 1 : 0), 0);
}

/** Share of the letter points kept: full from 85% of sums right, less below, nothing with no sums right. */
export function sumFactor(sumsRight: number, sums: number): number {
  if (sums <= 0) return 1;
  const acc = sumsRight / sums;
  return acc >= SUM_TARGET ? 1 : round(acc / SUM_TARGET, 2);
}

/** Points per letter in its right spot: 5 per letter in the set. */
export const pointsPerLetter = (size: number) => 5 * size;

/**
 * The next set's size: one longer after a perfect set with the sums kept up, one shorter when
 * half or fewer letters were right, else the same.
 */
export function nextSize(size: number, right: number, sumsOk: boolean): number {
  if (right === size && sumsOk) return Math.min(MAX_SIZE, size + 1);
  if (right * 2 <= size) return Math.max(MIN_SIZE, size - 1);
  return size;
}

export interface SetResult {
  size: number;
  letters: string[];
  recalled: (string | null)[];
  right: number;
  sumsRight: number;
  /** Sums with no answer in time count as wrong. */
  sumsMissed: number;
  factor: number;
  points: number;
}

export function scoreSet(plan: SetPlan, recalled: (string | null)[], sumAnswers: (boolean | null)[]): SetResult {
  const right = rightSpots(plan.letters, recalled);
  const sumsRight = plan.sums.filter((s, i) => sumAnswers[i] === s.correct).length;
  const factor = sumFactor(sumsRight, plan.sums.length);
  return {
    size: plan.size,
    letters: plan.letters,
    recalled,
    right,
    sumsRight,
    sumsMissed: sumAnswers.filter((a) => a == null).length,
    factor,
    points: Math.round(right * pointsPerLetter(plan.size) * factor),
  };
}

export interface Summary {
  sets: number;
  letters: number;
  lettersRight: number;
  sums: number;
  sumsRight: number;
  sumAccuracy: number;
  /** Largest set recalled perfectly. */
  bestSpan: number;
  points: number;
}

export function summarize(results: readonly SetResult[]): Summary {
  const sums = results.reduce((s, r) => s + r.size, 0);
  const sumsRight = results.reduce((s, r) => s + r.sumsRight, 0);
  return {
    sets: results.length,
    letters: sums,
    lettersRight: results.reduce((s, r) => s + r.right, 0),
    sums,
    sumsRight,
    sumAccuracy: sums ? round((sumsRight / sums) * 100) : 0,
    bestSpan: results.reduce((m, r) => (r.right === r.size ? Math.max(m, r.size) : m), 0),
    points: results.reduce((s, r) => s + r.points, 0),
  };
}
