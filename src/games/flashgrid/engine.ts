import { pickUnique, type Rng } from '../../core/utils/random';
import { GRID_SIZES, MIN_START_TILES, type FlashGridSettings } from './settings';

/** Largest grid side; the grid grows up to this as patterns get bigger. */
export const MAX_GRID = GRID_SIZES[GRID_SIZES.length - 1];
/** At most this share of the grid is lit, so a pattern never fills the board. */
export const MAX_FILL = 0.4;
/** Fewest lit tiles: mistakes never take a pattern below this. */
export const MIN_TILES = MIN_START_TILES;
/** Most lit tiles: 40% of the largest grid. */
export const MAX_TILES = Math.floor(MAX_GRID * MAX_GRID * MAX_FILL);

export interface BoardRecord {
  board: number;
  tiles: number;
  grid: number;
  /** The lit cells, row-major indexes. */
  pattern: number[];
  /** Pattern cells tapped, in tap order. */
  found: number[];
  /** Cells tapped that were not in the pattern, in tap order. */
  wrong: number[];
  perfect: boolean;
  /** Time from the pattern going dark to the last tap, ms. */
  timeMs: number;
}

export interface FlashGridState {
  /** Boards in the game. */
  boards: number;
  /** Smallest grid side (from the settings). */
  minGrid: number;
  tiles: number;
  grid: number;
  pattern: number[];
  found: number[];
  wrong: number[];
  records: BoardRecord[];
  over: boolean;
}

export type TapOutcome = 'hit' | 'miss' | 'ignored';

/** Smallest grid (at least `minGrid`) that fits `tiles` lit tiles within MAX_FILL. */
export function gridFor(tiles: number, minGrid: number): number {
  let g = Math.max(minGrid, GRID_SIZES[0]);
  while (g < MAX_GRID && tiles > Math.floor(g * g * MAX_FILL)) g++;
  return g;
}

/** Tiles on the next board: one more after a perfect board, one fewer after a mistake. */
export function nextTiles(tiles: number, perfect: boolean): number {
  return perfect ? Math.min(MAX_TILES, tiles + 1) : Math.max(MIN_TILES, tiles - 1);
}

export function buildPattern(tiles: number, grid: number, rng: Rng = Math.random): number[] {
  const cells = Array.from({ length: grid * grid }, (_, i) => i);
  return pickUnique(cells, Math.min(tiles, cells.length), rng).sort((a, b) => a - b);
}

function boardWith(state: Omit<FlashGridState, 'grid' | 'pattern' | 'found' | 'wrong'>, rng: Rng): FlashGridState {
  const grid = gridFor(state.tiles, state.minGrid);
  return { ...state, grid, pattern: buildPattern(state.tiles, grid, rng), found: [], wrong: [] };
}

export function createGame(settings: FlashGridSettings, rng: Rng = Math.random): FlashGridState {
  // A start that doesn't fit the start grid's fill limit still gets the start grid as a floor; gridFor grows it.
  return boardWith({ boards: settings.boards, minGrid: settings.grid, tiles: settings.startTiles, records: [], over: false }, rng);
}

/** Taps used so far on this board (each board gets as many taps as it has lit tiles). */
export function tapsUsed(state: Pick<FlashGridState, 'found' | 'wrong'>): number {
  return state.found.length + state.wrong.length;
}

/**
 * Taps one cell. A lit cell is found; any other cell is a wrong tap. Tapping a cell already
 * tapped does nothing. The board ends once taps used equals the number of lit tiles, so a
 * perfect board is one where every tap was right. Then the next board is built.
 */
export function tap(
  state: FlashGridState,
  cell: number,
  timeMs: number,
  rng: Rng = Math.random,
): { state: FlashGridState; outcome: TapOutcome; record?: BoardRecord } {
  if (state.over || !Number.isInteger(cell) || cell < 0 || cell >= state.grid * state.grid) return { state, outcome: 'ignored' };
  if (state.found.includes(cell) || state.wrong.includes(cell)) return { state, outcome: 'ignored' };
  const hit = state.pattern.includes(cell);
  const tapped = hit ? { ...state, found: [...state.found, cell] } : { ...state, wrong: [...state.wrong, cell] };
  const outcome: TapOutcome = hit ? 'hit' : 'miss';
  if (tapsUsed(tapped) < state.tiles) return { state: tapped, outcome };

  const record: BoardRecord = {
    board: state.records.length + 1,
    tiles: state.tiles,
    grid: state.grid,
    pattern: state.pattern,
    found: tapped.found,
    wrong: tapped.wrong,
    perfect: tapped.wrong.length === 0,
    timeMs: Math.max(0, Math.round(timeMs)),
  };
  const records = [...state.records, record];
  if (records.length >= state.boards) {
    // Keep the last board on screen so the answer can be shown.
    return { state: { ...tapped, records, over: true }, outcome, record };
  }
  const next = boardWith({ boards: state.boards, minGrid: state.minGrid, tiles: nextTiles(state.tiles, record.perfect), records, over: false }, rng);
  return { state: next, outcome, record };
}

export interface FlashGridSummary {
  boards: number;
  perfectBoards: number;
  /** Pattern tiles tapped over the game. */
  correctTiles: number;
  wrongTaps: number;
  /** Σ found × pattern size over boards: what tile points are built from. */
  weightedTiles: number;
  /** Largest pattern recalled perfectly (0 if none). */
  bestTiles: number;
  /** Percent of taps that were right. */
  accuracy: number;
}

export function summarize(records: readonly BoardRecord[]): FlashGridSummary {
  const correctTiles = records.reduce((s, r) => s + r.found.length, 0);
  const wrongTaps = records.reduce((s, r) => s + r.wrong.length, 0);
  const taps = correctTiles + wrongTaps;
  return {
    boards: records.length,
    perfectBoards: records.filter((r) => r.perfect).length,
    correctTiles,
    wrongTaps,
    weightedTiles: records.reduce((s, r) => s + r.found.length * r.tiles, 0),
    bestTiles: records.reduce((best, r) => (r.perfect ? Math.max(best, r.tiles) : best), 0),
    accuracy: taps ? Math.round((correctTiles / taps) * 100) : 0,
  };
}

/** "r2c3" for a cell. */
export function cellLabel(grid: number, cell: number): string {
  return `r${Math.floor(cell / grid) + 1}c${(cell % grid) + 1}`;
}

export function cellsText(grid: number, cells: readonly number[]): string {
  return cells.length ? cells.map((c) => cellLabel(grid, c)).join(' ') : '—';
}
