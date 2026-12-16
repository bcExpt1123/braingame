import { pickUnique, shuffle, type Rng } from '../../core/utils/random';
import type { RotationMode, TurnedMapSettings } from './settings';

/** The item shapes, each with its own color (drawn in Board). */
export const KINDS = ['circle', 'square', 'triangle', 'star', 'diamond', 'hexagon', 'plus', 'drop'] as const;
export type Kind = (typeof KINDS)[number];

/** A cell of the map, in the map's own (unturned) rows and columns. */
export interface Cell {
  row: number;
  col: number;
}

export interface Item {
  kind: Kind;
  cell: Cell;
}

export interface Round {
  items: Item[];
  /** Clockwise turn of the map, degrees. */
  angle: number;
  /** The order in which items are asked for (indexes into items). */
  order: number[];
}

export interface Placement {
  kind: Kind;
  cell: Cell;
  answer: Cell;
  correct: boolean;
  /** Distance from the right cell, in cells (0 when right). */
  missCells: number;
}

export interface RoundRecord {
  angle: number;
  placements: Placement[];
  correct: number;
  perfect: boolean;
}

export interface TurnedMapState {
  grid: number;
  rounds: Round[];
  /** The round being played (equals rounds.length when all are done). */
  index: number;
  /** Cells chosen so far in the current round, in prompt order. */
  answers: Cell[];
  records: RoundRecord[];
}

/** How long the map is shown before it turns: 2 s + 0.8 s per item. */
export const STUDY_BASE_MS = 2000;
export const STUDY_PER_ITEM_MS = 800;
/** In "any angle" mode the turn is at least this far from upright, in 5° steps. */
export const MIN_ANY_ANGLE = 20;

export function studyMs(items: number): number {
  return STUDY_BASE_MS + STUDY_PER_ITEM_MS * items;
}

export function sameCell(a: Cell, b: Cell): boolean {
  return a.row === b.row && a.col === b.col;
}

export function cellDistance(a: Cell, b: Cell): number {
  return Math.hypot(a.row - b.row, a.col - b.col);
}

/** One turn per round: 90° steps come up equally often in random order; any angle is 20°–340° in 5° steps. */
export function makeAngles(mode: RotationMode, rounds: number, rng: Rng = Math.random): number[] {
  if (mode === 'quarter') {
    const pool: number[] = [];
    while (pool.length < rounds) pool.push(...shuffle([90, 180, 270], rng));
    return shuffle(pool.slice(0, rounds), rng);
  }
  const steps = (360 - 2 * MIN_ANY_ANGLE) / 5 + 1;
  return Array.from({ length: rounds }, () => MIN_ANY_ANGLE + Math.floor(rng() * steps) * 5);
}

/** `count` items of different kinds on different cells. */
export function makeItems(grid: number, count: number, rng: Rng = Math.random): Item[] {
  const cells = pickUnique(
    Array.from({ length: grid * grid }, (_, i) => i),
    count,
    rng,
  );
  const kinds = pickUnique(KINDS, count, rng);
  return cells.map((i, k) => ({ kind: kinds[k], cell: { row: Math.floor(i / grid), col: i % grid } }));
}

function makeRound(grid: number, items: number, angle: number, rng: Rng): Round {
  return {
    items: makeItems(grid, items, rng),
    angle,
    order: shuffle(
      Array.from({ length: items }, (_, i) => i),
      rng,
    ),
  };
}

export function createGame(settings: TurnedMapSettings, rng: Rng = Math.random): TurnedMapState {
  const items = Math.min(settings.items, settings.grid * settings.grid, KINDS.length);
  const angles = makeAngles(settings.rotation, settings.rounds, rng);
  return {
    grid: settings.grid,
    rounds: angles.map((a) => makeRound(settings.grid, items, a, rng)),
    index: 0,
    answers: [],
    records: [],
  };
}

export function currentRound(state: TurnedMapState): Round | undefined {
  return state.rounds[state.index];
}

/** The item asked for now, or undefined when the round is fully placed. */
export function currentItem(state: TurnedMapState): Item | undefined {
  const round = currentRound(state);
  if (!round || state.answers.length >= round.items.length) return undefined;
  return round.items[round.order[state.answers.length]];
}

/** A new layout for the current round (same turn), e.g. after a pause during study. */
export function rerollRound(state: TurnedMapState, rng: Rng = Math.random): TurnedMapState {
  const round = currentRound(state);
  if (!round) return state;
  const rounds = state.rounds.slice();
  rounds[state.index] = makeRound(state.grid, round.items.length, round.angle, rng);
  return { ...state, rounds, answers: [] };
}

export function isTaken(state: TurnedMapState, cell: Cell): boolean {
  return state.answers.some((a) => sameCell(a, cell));
}

export interface PlaceResult {
  state: TurnedMapState;
  /** Set when this placement finished the round. */
  record?: RoundRecord;
  /** True when that was the last round. */
  done: boolean;
}

/** Puts the item asked for on `cell`. A cell that is off the map or already used is ignored. */
export function place(state: TurnedMapState, cell: Cell): PlaceResult {
  const round = currentRound(state);
  const g = state.grid;
  if (!round || !currentItem(state) || cell.row < 0 || cell.col < 0 || cell.row >= g || cell.col >= g || isTaken(state, cell)) {
    return { state, done: false };
  }
  const answers = [...state.answers, cell];
  if (answers.length < round.items.length) return { state: { ...state, answers }, done: false };
  const placements = round.order.map((itemIndex, k): Placement => {
    const item = round.items[itemIndex];
    const answer = answers[k];
    const correct = sameCell(item.cell, answer);
    return { kind: item.kind, cell: item.cell, answer, correct, missCells: correct ? 0 : cellDistance(item.cell, answer) };
  });
  const correct = placements.filter((p) => p.correct).length;
  const record: RoundRecord = { angle: round.angle, placements, correct, perfect: correct === placements.length };
  const next = { ...state, answers, records: [...state.records, record] };
  return { state: next, record, done: next.records.length >= state.rounds.length };
}

/** Moves on to the next round after a finished one. */
export function nextRound(state: TurnedMapState): TurnedMapState {
  if (state.records.length <= state.index) return state;
  return { ...state, index: state.index + 1, answers: [] };
}

export interface TurnedMapSummary {
  rounds: number;
  items: number;
  correct: number;
  /** Share of items put back right, %. */
  accuracy: number;
  perfectRounds: number;
  /** Average distance of wrong placements from the right cell, in cells (0 when none were wrong). */
  avgMissCells: number;
}

export function summarize(state: TurnedMapState): TurnedMapSummary {
  const all = state.records.flatMap((r) => r.placements);
  const correct = all.filter((p) => p.correct).length;
  const misses = all.filter((p) => !p.correct);
  return {
    rounds: state.records.length,
    items: all.length,
    correct,
    accuracy: all.length ? Math.round((correct / all.length) * 100) : 0,
    perfectRounds: state.records.filter((r) => r.perfect).length,
    avgMissCells: misses.length ? Math.round((misses.reduce((s, p) => s + p.missCells, 0) / misses.length) * 10) / 10 : 0,
  };
}
