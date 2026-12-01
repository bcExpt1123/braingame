import { mean } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import type { SequenceMode, SequenceOrder, SequenceSettings } from './settings';

/** Longest sequence; recalling it ends the game with a perfect run. */
export const MAX_LENGTH = 15;

export interface RoundRecord {
  length: number;
  /** The sequence as shown. */
  sequence: number[];
  /** What was entered, up to and including the first wrong item. */
  entered: number[];
  correct: boolean;
  /** Time from the end of the playback to the last item entered, ms. */
  timeMs: number;
}

export interface SequenceState {
  mode: SequenceMode;
  order: SequenceOrder;
  /** Squares: cells in the grid; digits: 10. */
  itemCount: number;
  lives: number;
  livesLeft: number;
  length: number;
  sequence: number[];
  input: number[];
  rounds: RoundRecord[];
  over: boolean;
}

export type EnterOutcome = 'progress' | 'recalled' | 'wrong' | 'ignored';

export const itemCountFor = (s: Pick<SequenceSettings, 'mode' | 'grid'>) => (s.mode === 'digits' ? 10 : s.grid * s.grid);

/** A random sequence where the same item never appears twice in a row (a repeat can't be seen on a grid). */
export function buildSequence(length: number, itemCount: number, rng: Rng = Math.random): number[] {
  const seq: number[] = [];
  for (let i = 0; i < length; i++) {
    let item: number;
    do item = randomInt(itemCount, rng);
    while (item === seq[i - 1]);
    seq.push(item);
  }
  return seq;
}

export function createGame(settings: SequenceSettings, rng: Rng = Math.random): SequenceState {
  const itemCount = itemCountFor(settings);
  return {
    mode: settings.mode,
    order: settings.order,
    itemCount,
    lives: settings.lives,
    livesLeft: settings.lives,
    length: settings.startLength,
    sequence: buildSequence(settings.startLength, itemCount, rng),
    input: [],
    rounds: [],
    over: false,
  };
}

/** The sequence in the order it has to be entered. */
export function expectedOrder(state: Pick<SequenceState, 'sequence' | 'order'>): number[] {
  return state.order === 'backward' ? [...state.sequence].reverse() : state.sequence;
}

/**
 * Enters one item. Each item is checked straight away: a wrong one ends the attempt and costs a life.
 * When an attempt ends, the next sequence is built (one longer after a success, the same length after a mistake).
 * `timeMs` is the time since the playback ended; it is stored when the attempt ends.
 */
export function enter(
  state: SequenceState,
  item: number,
  timeMs: number,
  rng: Rng = Math.random,
): { state: SequenceState; outcome: EnterOutcome; record?: RoundRecord } {
  if (state.over || !Number.isInteger(item) || item < 0 || item >= state.itemCount) return { state, outcome: 'ignored' };
  const expected = expectedOrder(state);
  const input = [...state.input, item];
  const correct = expected[input.length - 1] === item;
  if (correct && input.length < expected.length) return { state: { ...state, input }, outcome: 'progress' };

  const record: RoundRecord = { length: state.length, sequence: state.sequence, entered: input, correct, timeMs: Math.max(0, Math.round(timeMs)) };
  const rounds = [...state.rounds, record];
  const livesLeft = correct ? state.livesLeft : state.livesLeft - 1;
  const length = correct ? state.length + 1 : state.length;
  const over = livesLeft <= 0 || length > MAX_LENGTH;
  const next: SequenceState = over
    ? { ...state, input, rounds, livesLeft, over }
    : { ...state, input: [], rounds, livesLeft, length, sequence: buildSequence(length, state.itemCount, rng) };
  return { state: next, outcome: correct ? 'recalled' : 'wrong', record };
}

/** Longest sequence recalled correctly (0 if none). */
export function bestSpan(rounds: readonly RoundRecord[]): number {
  return rounds.reduce((best, r) => (r.correct ? Math.max(best, r.length) : best), 0);
}

export interface SequenceSummary {
  attempts: number;
  recalled: number;
  mistakes: number;
  bestSpan: number;
  /** Σ length over correct sequences: what the score is built from. */
  recalledItems: number;
  /** Mean time per item over correct sequences, ms. */
  msPerItem: number;
}

export function summarize(rounds: readonly RoundRecord[]): SequenceSummary {
  const ok = rounds.filter((r) => r.correct);
  return {
    attempts: rounds.length,
    recalled: ok.length,
    mistakes: rounds.length - ok.length,
    bestSpan: bestSpan(rounds),
    recalledItems: ok.reduce((s, r) => s + r.length, 0),
    msPerItem: ok.length ? Math.round(mean(ok.map((r) => r.timeMs / r.length))) : 0,
  };
}

/** Readable item: a digit, or a grid cell as row and column ("r2c3"). */
export function itemLabel(mode: SequenceMode, grid: number, item: number): string {
  if (mode === 'digits') return String(item);
  return `r${Math.floor(item / grid) + 1}c${(item % grid) + 1}`;
}

export function sequenceText(mode: SequenceMode, grid: number, items: readonly number[]): string {
  return items.map((i) => itemLabel(mode, grid, i)).join(mode === 'digits' ? '' : ' ');
}
