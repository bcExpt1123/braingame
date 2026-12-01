import { pickUnique, type Rng } from '../../core/utils/random';
import { difficultyOf, type FlipGridSettings, type FlipPattern } from './settings';

/** Largest null space searched exhaustively for the shortest solution (2^this combinations). */
const MAX_FREE_SEARCH = 16;

export interface FlipGridState {
  size: number;
  pattern: FlipPattern;
  /** true = lit. Row-major. */
  lights: boolean[];
  /** The board as dealt, for Reset. */
  initial: boolean[];
  /** Fewest taps that solve the dealt board. */
  par: number;
  moves: number;
  hints: number;
  solved: boolean;
}

/** Tiles flipped by tapping `index`: the tile itself plus its neighbours in the pattern. */
export function flipped(size: number, pattern: FlipPattern, index: number): number[] {
  const r = Math.floor(index / size);
  const c = index % size;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (pattern === 'plus' && dr !== 0 && dc !== 0) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < size && cc >= 0 && cc < size) out.push(rr * size + cc);
    }
  }
  return out;
}

export function applyTap(lights: readonly boolean[], size: number, pattern: FlipPattern, index: number): boolean[] {
  const next = lights.slice();
  for (const i of flipped(size, pattern, index)) next[i] = !next[i];
  return next;
}

/**
 * The shortest set of taps that turns every tile dark, or null if there is none.
 * Solves A·x = lights over GF(2) by Gaussian elimination, then searches the null space
 * (taps that change nothing when used together) for the solution with the fewest taps.
 */
export function solve(lights: readonly boolean[], size: number, pattern: FlipPattern): number[] | null {
  const n = size * size;
  // Row j: which taps flip tile j (the pattern is symmetric, so that's flipped(j)), plus the target bit.
  const rows: Uint8Array[] = [];
  for (let j = 0; j < n; j++) {
    const row = new Uint8Array(n + 1);
    for (const i of flipped(size, pattern, j)) row[i] = 1;
    row[n] = lights[j] ? 1 : 0;
    rows.push(row);
  }
  const pivotCols: number[] = [];
  let rank = 0;
  for (let col = 0; col < n && rank < n; col++) {
    let p = rank;
    while (p < n && !rows[p][col]) p++;
    if (p === n) continue;
    [rows[rank], rows[p]] = [rows[p], rows[rank]];
    for (let r = 0; r < n; r++) {
      if (r !== rank && rows[r][col]) for (let k = col; k <= n; k++) rows[r][k] ^= rows[rank][k];
    }
    pivotCols.push(col);
    rank++;
  }
  for (let r = rank; r < n; r++) if (rows[r][n]) return null;

  const isPivot = new Uint8Array(n);
  for (const c of pivotCols) isPivot[c] = 1;
  const free = Array.from({ length: n }, (_, i) => i).filter((i) => !isPivot[i]);
  // x = particular (free vars 0) + any combination of null-space vectors (one per free var).
  const particular = new Uint8Array(n);
  pivotCols.forEach((c, r) => (particular[c] = rows[r][n]));
  const basis = free.map((f) => {
    const v = new Uint8Array(n);
    v[f] = 1;
    pivotCols.forEach((c, r) => (v[c] = rows[r][f]));
    return v;
  });

  let best = particular;
  let bestWeight = particular.reduce((s, b) => s + b, 0);
  if (basis.length > 0 && basis.length <= MAX_FREE_SEARCH) {
    const x = particular.slice();
    // Gray code: each step flips one basis vector in or out.
    for (let g = 1; g < 1 << basis.length; g++) {
      const bit = Math.log2(g & -g);
      const v = basis[bit];
      for (let i = 0; i < n; i++) x[i] ^= v[i];
      const w = x.reduce((s, b) => s + b, 0);
      if (w < bestWeight) {
        bestWeight = w;
        best = x.slice();
      }
    }
  }
  const taps: number[] = [];
  best.forEach((b, i) => b && taps.push(i));
  return taps;
}

/**
 * Deals a puzzle that can always be solved: start from a dark board and tap a random set of tiles.
 * Retries in the rare case the taps cancel out completely.
 */
export function createGame(settings: FlipGridSettings, rng: Rng = Math.random): FlipGridState {
  const { size, pattern } = settings;
  const n = size * size;
  const presses = Math.max(1, Math.round(n * difficultyOf(settings.difficulty).scramble));
  for (;;) {
    let lights: boolean[] = Array(n).fill(false);
    for (const i of pickUnique(Array.from({ length: n }, (_, k) => k), presses, rng)) lights = applyTap(lights, size, pattern, i);
    const solution = solve(lights, size, pattern);
    if (solution && solution.length > 0) {
      return { size, pattern, lights, initial: lights, par: solution.length, moves: 0, hints: 0, solved: false };
    }
  }
}

export const litCount = (lights: readonly boolean[]) => lights.filter(Boolean).length;

export function tap(state: FlipGridState, index: number): { state: FlipGridState; flipped: number[] } {
  if (state.solved || index < 0 || index >= state.lights.length) return { state, flipped: [] };
  const lights = applyTap(state.lights, state.size, state.pattern, index);
  return {
    state: { ...state, lights, moves: state.moves + 1, solved: litCount(lights) === 0 },
    flipped: flipped(state.size, state.pattern, index),
  };
}

/** Puts the dealt board back. Moves already made still count. */
export function reset(state: FlipGridState): FlipGridState {
  return state.solved ? state : { ...state, lights: state.initial };
}

/** A tile from a shortest solution of the board as it is now, and the number of taps left; counts as a hint. */
export function hint(state: FlipGridState): { state: FlipGridState; index: number | null; remaining: number } {
  if (state.solved) return { state, index: null, remaining: 0 };
  const solution = solve(state.lights, state.size, state.pattern) ?? [];
  return { state: { ...state, hints: state.hints + 1 }, index: solution[0] ?? null, remaining: solution.length };
}
