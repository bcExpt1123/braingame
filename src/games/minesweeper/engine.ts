import { pickUnique, type Rng } from '../../core/utils/random';

export type CellState = 'hidden' | 'revealed' | 'flagged';

export interface Cell {
  mine: boolean;
  /** Number of neighbouring mines. */
  adj: number;
  state: CellState;
}

export interface MinesweeperState {
  rows: number;
  cols: number;
  mines: number;
  cells: Cell[];
  /** Mines are placed on the first reveal so the first click is always safe. */
  placed: boolean;
  status: 'playing' | 'won' | 'lost';
  revealedCount: number;
  flags: number;
  explodedIndex: number | null;
}

export interface MoveResult {
  state: MinesweeperState;
  /** Indices revealed by this move (empty when the move was ignored). */
  opened: number[];
  exploded: boolean;
  /** True when this move placed the mines. */
  placedNow: boolean;
}

export function createBoard(rows: number, cols: number, mines: number): MinesweeperState {
  return {
    rows,
    cols,
    mines,
    cells: Array.from({ length: rows * cols }, () => ({ mine: false, adj: 0, state: 'hidden' as CellState })),
    placed: false,
    status: 'playing',
    revealedCount: 0,
    flags: 0,
    explodedIndex: null,
  };
}

export function neighbors(index: number, rows: number, cols: number): number[] {
  const r = Math.floor(index / cols);
  const c = index % cols;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) out.push(nr * cols + nc);
    }
  }
  return out;
}

/** Places mines anywhere except `safeIndex` and its neighbours, then counts neighbours. */
export function placeMines(state: MinesweeperState, safeIndex: number, rng: Rng = Math.random): MinesweeperState {
  const { rows, cols, mines } = state;
  const safe = new Set([safeIndex, ...neighbors(safeIndex, rows, cols)]);
  let candidates = state.cells.map((_, i) => i).filter((i) => !safe.has(i));
  if (candidates.length < mines) candidates = state.cells.map((_, i) => i).filter((i) => i !== safeIndex);
  const mineSet = new Set(pickUnique(candidates, mines, rng));
  const cells = state.cells.map((cell, i) => ({ ...cell, mine: mineSet.has(i), adj: 0 }));
  cells.forEach((cell, i) => {
    cell.adj = neighbors(i, rows, cols).filter((n) => mineSet.has(n)).length;
  });
  return { ...state, cells, placed: true };
}

export function mineIndices(state: MinesweeperState): number[] {
  return state.cells.flatMap((c, i) => (c.mine ? [i] : []));
}

/** Iterative flood fill: opens `start` and spreads through zero cells. Mutates `cells`. */
function floodOpen(cells: Cell[], rows: number, cols: number, start: number): number[] {
  const opened: number[] = [];
  const stack = [start];
  while (stack.length) {
    const i = stack.pop()!;
    const cell = cells[i];
    if (cell.state !== 'hidden' || cell.mine) continue;
    cells[i] = { ...cell, state: 'revealed' };
    opened.push(i);
    if (cell.adj === 0) {
      for (const n of neighbors(i, rows, cols)) if (cells[n].state === 'hidden') stack.push(n);
    }
  }
  return opened;
}

function settle(base: MinesweeperState, cells: Cell[], opened: number[], explodedAt: number | null): MinesweeperState {
  if (explodedAt != null) {
    return { ...base, cells, status: 'lost', explodedIndex: explodedAt, revealedCount: base.revealedCount + opened.length };
  }
  const revealedCount = base.revealedCount + opened.length;
  const won = revealedCount === base.rows * base.cols - base.mines;
  if (!won) return { ...base, cells, revealedCount };
  // Flag every mine on a win.
  const flagged = cells.map((c) => (c.mine && c.state !== 'flagged' ? { ...c, state: 'flagged' as CellState } : c));
  return { ...base, cells: flagged, revealedCount, status: 'won', flags: base.mines };
}

const ignored = (state: MinesweeperState): MoveResult => ({ state, opened: [], exploded: false, placedNow: false });

export function reveal(state: MinesweeperState, index: number, rng: Rng = Math.random): MoveResult {
  if (state.status !== 'playing' || state.cells[index]?.state !== 'hidden') return ignored(state);
  const placedNow = !state.placed;
  const base = placedNow ? placeMines(state, index, rng) : state;
  const cells = base.cells.slice();
  if (cells[index].mine) {
    cells[index] = { ...cells[index], state: 'revealed' };
    return { state: settle(base, cells, [index], index), opened: [index], exploded: true, placedNow };
  }
  const opened = floodOpen(cells, base.rows, base.cols, index);
  return { state: settle(base, cells, opened, null), opened, exploded: false, placedNow };
}

/** Reveals the hidden neighbours of a number whose flag count matches it. */
export function chord(state: MinesweeperState, index: number): MoveResult {
  const cell = state.cells[index];
  if (state.status !== 'playing' || !cell || cell.state !== 'revealed' || cell.adj === 0) return ignored(state);
  const around = neighbors(index, state.rows, state.cols);
  const flagsAround = around.filter((n) => state.cells[n].state === 'flagged').length;
  if (flagsAround !== cell.adj) return ignored(state);
  const hidden = around.filter((n) => state.cells[n].state === 'hidden');
  if (hidden.length === 0) return ignored(state);

  const cells = state.cells.slice();
  const opened: number[] = [];
  let explodedAt: number | null = null;
  for (const n of hidden) {
    if (cells[n].mine) {
      cells[n] = { ...cells[n], state: 'revealed' };
      opened.push(n);
      explodedAt ??= n;
    } else {
      opened.push(...floodOpen(cells, state.rows, state.cols, n));
    }
  }
  return { state: settle(state, cells, opened, explodedAt), opened, exploded: explodedAt != null, placedNow: false };
}

export function toggleFlag(state: MinesweeperState, index: number): { state: MinesweeperState; flagged: boolean | null } {
  const cell = state.cells[index];
  if (state.status !== 'playing' || !cell || cell.state === 'revealed') return { state, flagged: null };
  const flagged = cell.state === 'hidden';
  const cells = state.cells.slice();
  cells[index] = { ...cell, state: flagged ? 'flagged' : 'hidden' };
  return { state: { ...state, cells, flags: state.flags + (flagged ? 1 : -1) }, flagged };
}

export function correctFlags(state: MinesweeperState): number {
  return state.cells.filter((c) => c.mine && c.state === 'flagged').length;
}
