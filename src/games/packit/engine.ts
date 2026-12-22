import { median } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { growShape, isChiral, mirror, normalize, sameUpToRotation, type Cell } from '../rotation/engine';
import type { PackItSettings } from './settings';

export type { Cell };

/** Points for a right fit, the most the speed bonus can add, and the cost of a wrong pick. */
export const FIT_POINTS = 50;
export const MAX_SPEED_BONUS = 50;
export const WRONG_PENALTY = 25;
export const CHOICES = 4;
/** Number of colors for the packed items around the gap. */
export const ITEM_COLORS = 5;

export interface PackedItem {
  cells: Cell[];
  color: number;
}

export interface Puzzle {
  cols: number;
  rows: number;
  /** The empty squares of the suitcase, in suitcase coordinates. */
  gap: Cell[];
  /** Everything already packed: blocks that fill every other square. */
  items: PackedItem[];
  /** Candidate pieces, each normalized to start at (0, 0). */
  choices: Cell[][];
  answer: number;
  /** True when the right piece is shown flipped (only with flips on). */
  flipped: boolean;
}

export interface PuzzleRecord {
  given: number | null;
  correct: boolean;
  rtMs: number;
  speedBonus: number;
  points: number;
}

export interface PackItState {
  settings: PackItSettings;
  puzzles: Puzzle[];
  records: PuzzleRecord[];
}

const k = ([x, y]: Cell) => `${x},${y}`;

/** The shape turned a quarter turn `turns` times, normalized. */
export function rotate(cells: readonly Cell[], turns: number): Cell[] {
  let c: readonly Cell[] = cells;
  for (let i = 0; i < ((turns % 4) + 4) % 4; i++) c = c.map(([x, y]) => [-y, x] as const);
  return normalize(c);
}

/** True when piece `b` fills a gap shaped like `a`: a rotation of it, or also a mirror image when flips are on. */
export function fits(a: readonly Cell[], b: readonly Cell[], flips: boolean): boolean {
  if (a.length !== b.length) return false;
  return sameUpToRotation(a, b) || (flips && sameUpToRotation(a, mirror(b)));
}

export function isConnected(cells: readonly Cell[]): boolean {
  if (cells.length === 0) return false;
  const set = new Set(cells.map(k));
  const seen = new Set([k(cells[0])]);
  const stack = [cells[0]];
  while (stack.length) {
    const [x, y] = stack.pop()!;
    for (const n of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as Cell[]) {
      if (set.has(k(n)) && !seen.has(k(n))) {
        seen.add(k(n));
        stack.push(n);
      }
    }
  }
  return seen.size === cells.length;
}

const neighbors = ([x, y]: Cell): Cell[] => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];

/** The shape with one square moved somewhere else, still in one piece: a near miss. */
export function nearMiss(cells: readonly Cell[], rng: Rng): Cell[] | null {
  for (let tries = 0; tries < 30; tries++) {
    const drop = randomInt(cells.length, rng);
    const rest = cells.filter((_, i) => i !== drop);
    if (!isConnected(rest)) continue;
    const taken = new Set(cells.map(k));
    const spots = rest.flatMap(neighbors).filter((c) => !taken.has(k(c)));
    if (!spots.length) continue;
    return normalize([...rest, spots[randomInt(spots.length, rng)]]);
  }
  return null;
}

/** The gap shape plus one extra square: used only when there are too few shapes of the same size (3 squares). */
function plusOne(cells: readonly Cell[], rng: Rng): Cell[] {
  const taken = new Set(cells.map(k));
  const spots = cells.flatMap(neighbors).filter((c) => !taken.has(k(c)));
  return normalize([...cells, spots[randomInt(spots.length, rng)]]);
}

export function suitcaseSize(size: number): { cols: number; rows: number } {
  return size <= 4 ? { cols: 5, rows: 4 } : { cols: 6, rows: 5 };
}

/** Splits the squares outside the gap into packed blocks of 1–4 squares, colored so neighbors differ where possible. */
function packAround(cols: number, rows: number, gap: readonly Cell[], rng: Rng): PackedItem[] {
  const owner = new Map<string, number>();
  for (const c of gap) owner.set(k(c), -1);
  const items: PackedItem[] = [];
  const all = shuffle(
    Array.from({ length: cols * rows }, (_, i) => [i % cols, Math.floor(i / cols)] as Cell),
    rng,
  );
  for (const start of all) {
    if (owner.has(k(start))) continue;
    const id = items.length;
    const cells: Cell[] = [start];
    owner.set(k(start), id);
    const want = 1 + randomInt(4, rng);
    while (cells.length < want) {
      const free = cells.flatMap(neighbors).filter(([x, y]) => x >= 0 && y >= 0 && x < cols && y < rows && !owner.has(k([x, y])));
      if (!free.length) break;
      const c = free[randomInt(free.length, rng)];
      owner.set(k(c), id);
      cells.push(c);
    }
    const near = new Set(cells.flatMap(neighbors).map((c) => owner.get(k(c))).filter((o): o is number => o != null && o >= 0 && o !== id));
    const used = new Set([...near].map((o) => items[o]?.color));
    const free = Array.from({ length: ITEM_COLORS }, (_, i) => i).filter((i) => !used.has(i));
    items.push({ cells, color: free.length ? free[randomInt(free.length, rng)] : randomInt(ITEM_COLORS, rng) });
  }
  return items;
}

export function makePuzzle(size: number, flips: boolean, rng: Rng = Math.random): Puzzle {
  const { cols, rows } = suitcaseSize(size);
  const shape = growShape(size, rng);
  const gapTurn = randomInt(4, rng);
  const gapShape = rotate(shape, gapTurn);
  const w = Math.max(...gapShape.map((c) => c[0])) + 1;
  const h = Math.max(...gapShape.map((c) => c[1])) + 1;
  const ox = randomInt(cols - w + 1, rng);
  const oy = randomInt(rows - h + 1, rng);
  const gap = gapShape.map(([x, y]) => [x + ox, y + oy] as Cell);

  // Distractors: the mirror image when flips are off (a trap), then near misses, then any other shape.
  const wrong: Cell[][] = [];
  const add = (c: Cell[] | null) => {
    if (!c || wrong.length >= CHOICES - 1 || fits(shape, c, flips)) return;
    if (wrong.some((x) => x.length === c.length && sameUpToRotation(x, c))) return;
    wrong.push(c);
  };
  if (!flips && isChiral(shape)) add(normalize(mirror(shape)));
  for (let i = 0; i < 40 && wrong.length < 2; i++) add(nearMiss(shape, rng));
  for (let i = 0; i < 80 && wrong.length < CHOICES - 1; i++) add(growShape(size, rng));
  for (let i = 0; i < 80 && wrong.length < CHOICES - 1; i++) add(plusOne(shape, rng));

  // The right piece is never shown in the gap's own orientation, and is flipped half the time when flips are on.
  const flipped = flips && isChiral(shape) && rng() < 0.5;
  const base = flipped ? normalize(mirror(shape)) : shape;
  const right = rotate(base, gapTurn + 1 + randomInt(3, rng));
  const choices = shuffle([right, ...wrong.map((c) => rotate(c, randomInt(4, rng)))], rng);
  return { cols, rows, gap, items: packAround(cols, rows, gap, rng), choices, answer: choices.indexOf(right), flipped };
}

export function createGame(settings: PackItSettings, rng: Rng = Math.random): PackItState {
  return { settings, puzzles: Array.from({ length: settings.rounds }, () => makePuzzle(settings.size, settings.flips, rng)), records: [] };
}

export const currentPuzzle = (s: PackItState): Puzzle | undefined => s.puzzles[s.records.length];
export const isDone = (s: PackItState) => s.records.length >= s.puzzles.length;
export const limitMs = (s: PackItState) => s.settings.puzzleSec * 1000;

export function speedBonus(rtMs: number, limit: number): number {
  return Math.round(MAX_SPEED_BONUS * Math.max(0, 1 - rtMs / limit));
}

/** Answers the current puzzle with a choice index, or null when time ran out. */
export function answer(s: PackItState, given: number | null, rtMs: number) {
  const p = currentPuzzle(s);
  if (!p) return null;
  const correct = given === p.answer;
  const bonus = correct ? speedBonus(rtMs, limitMs(s)) : 0;
  const record: PuzzleRecord = { given, correct, rtMs: Math.round(rtMs), speedBonus: bonus, points: correct ? FIT_POINTS + bonus : given == null ? 0 : -WRONG_PENALTY };
  const next = { ...s, records: [...s.records, record] };
  return { state: next, record, done: isDone(next) };
}

export interface PackItSummary {
  answered: number;
  correct: number;
  wrong: number;
  timeouts: number;
  accuracy: number;
  speedBonus: number;
  medianRtMs: number;
}

export function summarize(s: PackItState): PackItSummary {
  const right = s.records.filter((r) => r.correct);
  const timeouts = s.records.filter((r) => r.given == null).length;
  return {
    answered: s.records.length,
    correct: right.length,
    wrong: s.records.length - right.length - timeouts,
    timeouts,
    accuracy: s.records.length ? Math.round((right.length / s.records.length) * 100) : 0,
    speedBonus: right.reduce((a, r) => a + r.speedBonus, 0),
    medianRtMs: Math.round(median(right.map((r) => r.rtMs))),
  };
}
