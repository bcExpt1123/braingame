import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { MIN_START, type SteppingOrder, type SteppingSettings } from './settings';

/** Pond width ÷ height. Stone positions are fractions of the pond's width (x) and height (y). */
export const POND_ASPECT = 4 / 3;
/** Shortest and longest path. A wrong tap never takes the next path below MIN_LENGTH. */
export const MIN_LENGTH = MIN_START;
export const MAX_LENGTH = 12;
/** From this length on, the hopper may come back to a stone it already landed on in the same path. */
export const REPEAT_FROM = 5;
/** Chance per hop of going back to an earlier stone, once repeats are allowed. */
export const REPEAT_CHANCE = 0.2;

export interface Stone {
  /** Centre, as a fraction of the pond width. */
  x: number;
  /** Centre, as a fraction of the pond height. */
  y: number;
}

/** Columns × rows of the layout grid: about 1.25 cells per stone, close to the pond's shape. */
export function layoutFor(count: number): { cols: number; rows: number } {
  const cells = count * 1.25;
  const cols = Math.ceil(Math.sqrt(cells * POND_ASPECT));
  return { cols, rows: Math.ceil(cells / cols) };
}

/** Stone diameter as a fraction of the pond width (the same for every path of a game). */
export function stoneSize(count: number): number {
  const { cols, rows } = layoutFor(count);
  return 0.7 * Math.min(1 / cols, 1 / POND_ASPECT / rows);
}

/**
 * Scatters `count` stones: each takes a random free cell of the layout grid and a random spot inside it,
 * so stones never overlap (they keep at least 30% of a cell apart) yet don't line up in a grid.
 */
export function placeStones(count: number, rng: Rng = Math.random): Stone[] {
  const { cols, rows } = layoutFor(count);
  const d = stoneSize(count);
  const cellW = 1 / cols;
  const cellH = 1 / POND_ASPECT / rows; // in pond-width units
  const cells = shuffle(
    Array.from({ length: cols * rows }, (_, i) => i),
    rng,
  ).slice(0, count);
  return cells.map((cell) => {
    const c = cell % cols;
    const r = Math.floor(cell / cols);
    const x = (c + 0.5) * cellW + (rng() - 0.5) * (cellW - d);
    const y = (r + 0.5) * cellH + (rng() - 0.5) * (cellH - d);
    return { x, y: y * POND_ASPECT };
  });
}

/**
 * A path of `length` landings. The hopper never stays on the same stone. Short paths visit each stone once;
 * from REPEAT_FROM on, a hop sometimes goes back to a stone landed on earlier, but not the one it just left
 * (and must go back, if every stone is used).
 */
export function buildPath(length: number, stoneCount: number, rng: Rng = Math.random): number[] {
  const path = [randomInt(stoneCount, rng)];
  while (path.length < length) {
    const cur = path[path.length - 1];
    const others = Array.from({ length: stoneCount }, (_, i) => i).filter((i) => i !== cur);
    const fresh = others.filter((i) => !path.includes(i));
    // A repeat never goes straight back to the stone just left (A → B → A is too easy to spot).
    const seen = others.filter((i) => path.includes(i) && i !== path[path.length - 2]);
    const repeat = length >= REPEAT_FROM && seen.length > 0 && rng() < REPEAT_CHANCE;
    const pool = repeat || fresh.length === 0 ? seen : fresh;
    path.push(pool[randomInt(pool.length, rng)]);
  }
  return path;
}

export interface PathRecord {
  length: number;
  /** The stones of this path, so the answer can be shown on them after the next ones are placed. */
  stones: Stone[];
  path: number[];
  /** What was tapped, up to and including the first wrong stone. */
  entered: number[];
  correct: boolean;
  /** From the end of the hops to the last tap, ms. */
  timeMs: number;
}

export interface SteppingState {
  order: SteppingOrder;
  stoneCount: number;
  totalPaths: number;
  length: number;
  stones: Stone[];
  path: number[];
  input: number[];
  records: PathRecord[];
  over: boolean;
}

export type TapOutcome = 'progress' | 'done' | 'wrong' | 'ignored';

export function createGame(settings: SteppingSettings, rng: Rng = Math.random): SteppingState {
  const length = Math.min(MAX_LENGTH, Math.max(MIN_LENGTH, settings.startLength));
  return {
    order: settings.order,
    stoneCount: settings.stones,
    totalPaths: settings.paths,
    length,
    stones: placeStones(settings.stones, rng),
    path: buildPath(length, settings.stones, rng),
    input: [],
    records: [],
    over: false,
  };
}

/** The stones in the order they have to be tapped. */
export function expectedOrder(state: Pick<SteppingState, 'path' | 'order'>): number[] {
  return state.order === 'reverse' ? [...state.path].reverse() : state.path;
}

/** Next path length: one more after a completed path, one fewer after a mistake. */
export function nextLength(length: number, correct: boolean): number {
  return correct ? Math.min(MAX_LENGTH, length + 1) : Math.max(MIN_LENGTH, length - 1);
}

/**
 * Taps one stone. Each tap is checked straight away: a wrong one ends the path. When a path ends, the stones are
 * scattered again and the next path is built, unless that was the last path.
 * `timeMs` is the time since the hops ended; it is stored when the path ends.
 */
export function tap(
  state: SteppingState,
  stone: number,
  timeMs: number,
  rng: Rng = Math.random,
): { state: SteppingState; outcome: TapOutcome; record?: PathRecord } {
  if (state.over || !Number.isInteger(stone) || stone < 0 || stone >= state.stoneCount) return { state, outcome: 'ignored' };
  const expected = expectedOrder(state);
  const input = [...state.input, stone];
  const correct = expected[input.length - 1] === stone;
  if (correct && input.length < expected.length) return { state: { ...state, input }, outcome: 'progress' };

  const record: PathRecord = {
    length: state.length,
    stones: state.stones,
    path: state.path,
    entered: input,
    correct,
    timeMs: Math.max(0, Math.round(timeMs)),
  };
  const records = [...state.records, record];
  const over = records.length >= state.totalPaths;
  const length = nextLength(state.length, correct);
  const next: SteppingState = over
    ? { ...state, input, records, over }
    : { ...state, input: [], records, length, stones: placeStones(state.stoneCount, rng), path: buildPath(length, state.stoneCount, rng) };
  return { state: next, outcome: correct ? 'done' : 'wrong', record };
}

/** Right taps in a record: the whole path if it was completed, else the taps before the wrong one. */
export const hopsRight = (r: PathRecord) => (r.correct ? r.length : r.entered.length - 1);

export interface SteppingSummary {
  paths: number;
  completed: number;
  mistakes: number;
  /** Longest path completed (0 if none). */
  longest: number;
  /** Lengths of the completed paths, in order. */
  completedLengths: number[];
  /** Right taps in paths that ended with a mistake. */
  partialHops: number;
  /** Every right tap. */
  hopsRecalled: number;
}

export function summarize(records: readonly PathRecord[]): SteppingSummary {
  const ok = records.filter((r) => r.correct);
  const bad = records.filter((r) => !r.correct);
  const partialHops = bad.reduce((s, r) => s + hopsRight(r), 0);
  return {
    paths: records.length,
    completed: ok.length,
    mistakes: bad.length,
    longest: ok.reduce((m, r) => Math.max(m, r.length), 0),
    completedLengths: ok.map((r) => r.length),
    partialHops,
    hopsRecalled: ok.reduce((s, r) => s + r.length, 0) + partialHops,
  };
}

/** Stones as 1-based numbers, e.g. "3 → 7 → 1", for the log. */
export function pathText(stones: readonly number[]): string {
  return stones.map((s) => s + 1).join(' → ');
}

/** Landing numbers on each stone (1-based, in tapping order), e.g. stone 4 → [2, 5] when it is tapped 2nd and 5th. */
export function landingNumbers(order: readonly number[]): Map<number, number[]> {
  const map = new Map<number, number[]>();
  order.forEach((stone, i) => map.set(stone, [...(map.get(stone) ?? []), i + 1]));
  return map;
}
