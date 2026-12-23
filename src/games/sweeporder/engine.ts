import { shuffle, type Rng } from '../../core/utils/random';
import type { Dir } from '../ripplesweeps/engine';
import { LENGTHS } from './settings';

/** Ring palettes as [dark band, light band]. */
export const PALETTES: readonly { name: string; colors: readonly [string, string] }[] = [
  { name: 'blue', colors: ['#1f3b57', '#e3edf6'] },
  { name: 'green', colors: ['#1d4f45', '#d8f0e6'] },
  { name: 'plum', colors: ['#4a2550', '#f1e2f3'] },
];
/** Ring spacing as a share of the disc radius: wide or narrow. */
export const SPACINGS = [0.38, 0.18] as const;

export interface Pattern {
  dir: Dir;
  spacing: 0 | 1;
  palette: number;
}

/** All 12 patterns: 2 directions × 2 spacings × 3 palettes. */
export const ALL_PATTERNS: readonly Pattern[] = (['out', 'in'] as Dir[]).flatMap((dir) =>
  ([0, 1] as const).flatMap((spacing) => PALETTES.map((_, palette) => ({ dir, spacing, palette }))),
);

export const patternName = (p: Pattern) => `${PALETTES[p.palette].name} ${p.spacing ? 'narrow' : 'wide'} rings moving ${p.dir === 'out' ? 'outward' : 'inward'}`;
export const MIN_LENGTH = LENGTHS[0];
export const MAX_LENGTH = LENGTHS[LENGTHS.length - 1];

export interface Round {
  /** The patterns in the order shown. */
  sequence: Pattern[];
  /** The answer tiles: indexes into sequence, shuffled (never already in order). */
  tiles: number[];
}

export function makeRound(length: number, rng: Rng = Math.random): Round {
  const sequence = shuffle(ALL_PATTERNS, rng).slice(0, length);
  let tiles: number[];
  do tiles = shuffle([...sequence.keys()], rng);
  while (tiles.every((t, i) => t === i));
  return { sequence, tiles };
}

/** How many places hold the right pattern: `order` lists sequence indexes in the order given. */
export const placedRight = (order: readonly number[]) => order.filter((t, i) => t === i).length;

/** Adaptive length: up one after a fully right round, down one when fewer than half were placed right. */
export function nextLength(length: number, right: number, adaptive: boolean): number {
  if (!adaptive) return length;
  if (right === length) return Math.min(MAX_LENGTH, length + 1);
  if (right * 2 < length) return Math.max(MIN_LENGTH, length - 1);
  return length;
}

export interface RoundResult {
  n: number;
  length: number;
  right: number;
  perfect: boolean;
}

export interface SweepOrderSummary {
  rounds: number;
  placed: number;
  placedRight: number;
  perfect: number;
  /** Longest sequence put fully in order (0 if none). */
  longest: number;
  finalLength: number;
}

export function summarize(results: readonly RoundResult[], finalLength: number): SweepOrderSummary {
  const perfect = results.filter((r) => r.perfect);
  return {
    rounds: results.length,
    placed: results.reduce((a, r) => a + r.length, 0),
    placedRight: results.reduce((a, r) => a + r.right, 0),
    perfect: perfect.length,
    longest: perfect.length ? Math.max(...perfect.map((r) => r.length)) : 0,
    finalLength,
  };
}
