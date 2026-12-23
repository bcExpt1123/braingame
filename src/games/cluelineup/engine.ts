import { shuffle, type Rng } from '../../core/utils/random';
import type { ClueSet } from './settings';

/** Items are numbered 0…n−1; a lineup lists the item in each spot, left to right. */
export type Lineup = number[];

export type Clue =
  | { type: 'left'; a: number; b: number }
  | { type: 'before'; a: number; b: number }
  | { type: 'next'; a: number; b: number }
  | { type: 'notnext'; a: number; b: number }
  | { type: 'between'; a: number; b: number; c: number }
  | { type: 'pos'; a: number; k: number }
  | { type: 'end'; a: number }
  | { type: 'notend'; a: number };

export const BASIC_TYPES: readonly Clue['type'][] = ['left', 'end', 'notend', 'pos'];
export const ALL_TYPES: readonly Clue['type'][] = [...BASIC_TYPES, 'before', 'next', 'notnext', 'between'];

/** Spot of each item in a lineup. */
export function spots(lineup: Lineup): number[] {
  const at: number[] = [];
  lineup.forEach((item, i) => (at[item] = i));
  return at;
}

export function holds(clue: Clue, at: readonly number[], n: number): boolean {
  switch (clue.type) {
    case 'left':
      return at[clue.a] < at[clue.b];
    case 'before':
      return at[clue.a] + 1 === at[clue.b];
    case 'next':
      return Math.abs(at[clue.a] - at[clue.b]) === 1;
    case 'notnext':
      return Math.abs(at[clue.a] - at[clue.b]) !== 1;
    case 'between':
      return Math.min(at[clue.b], at[clue.c]) < at[clue.a] && at[clue.a] < Math.max(at[clue.b], at[clue.c]);
    case 'pos':
      return at[clue.a] === clue.k;
    case 'end':
      return at[clue.a] === 0 || at[clue.a] === n - 1;
    case 'notend':
      return at[clue.a] !== 0 && at[clue.a] !== n - 1;
  }
}

/** Every ordering of 0…n−1. */
export function permutations(n: number): Lineup[] {
  const out: Lineup[] = [];
  const cur: number[] = [];
  const used = Array(n).fill(false);
  const go = () => {
    if (cur.length === n) return void out.push([...cur]);
    for (let i = 0; i < n; i++) {
      if (used[i]) continue;
      used[i] = true;
      cur.push(i);
      go();
      cur.pop();
      used[i] = false;
    }
  };
  go();
  return out;
}

/** Lineups that satisfy every clue. */
export function solutions(clues: readonly Clue[], n: number, from: readonly Lineup[] = permutations(n)): Lineup[] {
  return from.filter((l) => {
    const at = spots(l);
    return clues.every((c) => holds(c, at, n));
  });
}

/** All clues of the given types that are true of the lineup. */
export function trueClues(lineup: Lineup, types: readonly Clue['type'][]): Clue[] {
  const n = lineup.length;
  const at = spots(lineup);
  const out: Clue[] = [];
  const want = new Set(types);
  for (let a = 0; a < n; a++) {
    if (want.has('pos')) out.push({ type: 'pos', a, k: at[a] });
    if (want.has('end') && (at[a] === 0 || at[a] === n - 1)) out.push({ type: 'end', a });
    if (want.has('notend') && at[a] !== 0 && at[a] !== n - 1) out.push({ type: 'notend', a });
    for (let b = 0; b < n; b++) {
      if (b === a) continue;
      if (want.has('left') && at[a] < at[b]) out.push({ type: 'left', a, b });
      if (want.has('before') && at[a] + 1 === at[b]) out.push({ type: 'before', a, b });
      if (b > a && want.has('next') && Math.abs(at[a] - at[b]) === 1) out.push({ type: 'next', a, b });
      if (b > a && want.has('notnext') && Math.abs(at[a] - at[b]) !== 1) out.push({ type: 'notnext', a, b });
      if (want.has('between'))
        for (let c = b + 1; c < n; c++) {
          if (c === a) continue;
          if (Math.min(at[b], at[c]) < at[a] && at[a] < Math.max(at[b], at[c])) out.push({ type: 'between', a, b, c });
        }
    }
  }
  return out;
}

export interface Puzzle {
  n: number;
  solution: Lineup;
  clues: Clue[];
}

/** Clues that give a spot away outright: used only when the others aren't enough. */
const isDirect = (c: Clue) => c.type === 'pos';

/**
 * A puzzle with exactly one solution. Takes a random lineup, adds true clues in random order
 * (spot-giving clues last) until only that lineup fits, then drops every clue that isn't needed,
 * so each clue left matters.
 */
export function makePuzzle(n: number, clueSet: ClueSet, rng: Rng = Math.random): Puzzle {
  const solution = shuffle(
    Array.from({ length: n }, (_, i) => i),
    rng,
  );
  const pool = trueClues(solution, clueSet === 'basic' ? BASIC_TYPES : ALL_TYPES);
  const ordered = [...shuffle(pool.filter((c) => !isDirect(c)), rng), ...shuffle(pool.filter(isDirect), rng)];
  const all = permutations(n);
  let left = all;
  const clues: Clue[] = [];
  for (const c of ordered) {
    if (left.length === 1) break;
    const next = solutions([c], n, left);
    if (next.length < left.length) {
      clues.push(c);
      left = next;
    }
  }
  // Drop clues the others make unnecessary, trying direct ones first.
  const order = shuffle(
    clues.map((_, i) => i),
    rng,
  ).sort((x, y) => Number(isDirect(clues[y])) - Number(isDirect(clues[x])));
  const keep = new Set(clues.map((_, i) => i));
  for (const i of order) {
    keep.delete(i);
    if (solutions([...keep].map((k) => clues[k]), n, all).length !== 1) keep.add(i);
  }
  return { n, solution, clues: shuffle([...keep].map((k) => clues[k]), rng) };
}

/** Indexes of clues the lineup breaks. */
export function brokenClues(puzzle: Puzzle, lineup: Lineup): number[] {
  const at = spots(lineup);
  return puzzle.clues.map((c, i) => (holds(c, at, puzzle.n) ? -1 : i)).filter((i) => i >= 0);
}

export const isSolved = (puzzle: Puzzle, lineup: Lineup) => lineup.length === puzzle.n && lineup.every((x, i) => x === puzzle.solution[i]);

export interface PuzzleResult {
  solved: boolean;
  wrongChecks: number;
  timeMs: number;
  clues: number;
}

export interface Summary {
  solved: number;
  puzzles: number;
  wrongChecks: number;
  /** Median time of solved puzzles, ms. */
  medianMs: number;
}

export function summarize(results: readonly PuzzleResult[]): Summary {
  const solved = results.filter((r) => r.solved).map((r) => r.timeMs).sort((a, b) => a - b);
  const mid = Math.floor(solved.length / 2);
  return {
    solved: solved.length,
    puzzles: results.length,
    wrongChecks: results.reduce((s, r) => s + r.wrongChecks, 0),
    medianMs: solved.length ? Math.round(solved.length % 2 ? solved[mid] : (solved[mid - 1] + solved[mid]) / 2) : 0,
  };
}

const ORDINAL = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th'];

/** Plain text of a clue, with `name` giving each item's name. */
export function clueText(c: Clue, n: number, name: (i: number) => string): string {
  switch (c.type) {
    case 'left':
      return `${name(c.a)} is somewhere left of ${name(c.b)}`;
    case 'before':
      return `${name(c.a)} is right before ${name(c.b)} (just to its left)`;
    case 'next':
      return `${name(c.a)} is next to ${name(c.b)}`;
    case 'notnext':
      return `${name(c.a)} is not next to ${name(c.b)}`;
    case 'between':
      return `${name(c.a)} is somewhere between ${name(c.b)} and ${name(c.c)}`;
    case 'pos':
      return c.k === 0 ? `${name(c.a)} is first` : c.k === n - 1 ? `${name(c.a)} is last` : `${name(c.a)} is ${ORDINAL[c.k]} from the left`;
    case 'end':
      return `${name(c.a)} is at one of the ends`;
    case 'notend':
      return `${name(c.a)} is not at either end`;
  }
}
