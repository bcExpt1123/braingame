import { letterLabel } from '../../core/utils/labels';
import { shuffle, type Rng } from '../../core/utils/random';
import type { ContentType, SchulteSettings } from './settings';

export interface SchulteState {
  size: number;
  /** The order the player must find the values in. */
  sequence: string[];
  /** cells[i] = value shown in grid cell i. */
  cells: string[];
  /** Index in `sequence` of the value to find next. */
  next: number;
  errors: number;
  shuffleOnHit: boolean;
}

export type TapOutcome = 'hit' | 'miss' | 'done' | 'ignored';

/** The ordered targets for a board of `count` cells. */
export function buildSequence(content: ContentType, count: number): string[] {
  switch (content) {
    case 'numbers':
      return Array.from({ length: count }, (_, i) => String(i + 1));
    case 'letters':
      return Array.from({ length: count }, (_, i) => letterLabel(i));
    case 'alternating':
      // 1, A, 2, B, 3, C …
      return Array.from({ length: count }, (_, i) => (i % 2 === 0 ? String(i / 2 + 1) : letterLabel((i - 1) / 2)));
  }
}

export function createGame(settings: SchulteSettings, rng: Rng = Math.random): SchulteState {
  const count = settings.size * settings.size;
  const sequence = buildSequence(settings.content, count);
  return {
    size: settings.size,
    sequence,
    cells: shuffle(sequence, rng),
    next: 0,
    errors: 0,
    shuffleOnHit: settings.shuffle,
  };
}

export function isFound(state: SchulteState, value: string): boolean {
  return state.sequence.indexOf(value) < state.next;
}

export function target(state: SchulteState): string | undefined {
  return state.sequence[state.next];
}

export function tap(
  state: SchulteState,
  cellIndex: number,
  rng: Rng = Math.random,
): { state: SchulteState; outcome: TapOutcome; value?: string } {
  const value = state.cells[cellIndex];
  if (value == null || state.next >= state.sequence.length) return { state, outcome: 'ignored' };
  if (isFound(state, value)) return { state, outcome: 'ignored', value };
  if (value !== state.sequence[state.next]) {
    return { state: { ...state, errors: state.errors + 1 }, outcome: 'miss', value };
  }
  const next = state.next + 1;
  const cells = state.shuffleOnHit && next < state.sequence.length ? shuffle(state.cells, rng) : state.cells;
  return { state: { ...state, next, cells }, outcome: next === state.sequence.length ? 'done' : 'hit', value };
}

/** The cell the keyboard cursor starts on: the centre, where the eyes should rest. */
export function centreCell(size: number): number {
  const mid = Math.floor(size / 2);
  return mid * size + mid;
}

/**
 * Moves the keyboard cursor for a navigation key, wrapping at the edges. Returns null for keys
 * that don't move it.
 */
export function moveCursor(index: number, size: number, key: string): number | null {
  const row = Math.floor(index / size);
  const col = index % size;
  const wrap = (n: number) => (n + size) % size;
  switch (key) {
    case 'ArrowUp':
      return wrap(row - 1) * size + col;
    case 'ArrowDown':
      return wrap(row + 1) * size + col;
    case 'ArrowLeft':
      return row * size + wrap(col - 1);
    case 'ArrowRight':
      return row * size + wrap(col + 1);
    case 'Home':
      return row * size;
    case 'End':
      return row * size + size - 1;
    default:
      return null;
  }
}
