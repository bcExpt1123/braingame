import { seededRng, shuffle, type Rng } from '../../core/utils/random';
import type { GridSize, HarborRouteSettings, MoveSlack } from './settings';

/*
 * A harbor on a grid: water, rocks, a start on the left edge and a dock on the right. Patrol boats
 * sail fixed patterns, one cell per turn: back and forth along a line, or round a loop. The player
 * plans the whole route first (a move or a wait per turn), then watches it play out. Caught means
 * ending a turn on a patrol's cell, or swapping cells with one.
 *
 * Everything is deterministic. A breadth-first search over (cell, turn) finds the fewest turns to
 * the dock; generation keeps only puzzles where that exists and the plain shortest route is caught.
 */

export type Cell = number;

export const GRID: Record<GridSize, number> = { small: 6, medium: 7, large: 8 };
export const ROCK_SHARE = 0.14;
export const EXTRA_MOVES: Record<MoveSlack, number> = { tight: 0, normal: 2, roomy: 4 };
export const PUZZLES_PER_GAME = 4;

export interface Patrol {
  kind: 'line' | 'loop';
  /** The cells of the pattern, in sailing order. */
  route: Cell[];
  /** Where in its cycle it is at turn 0. */
  phase: number;
}

export interface Puzzle {
  size: number;
  rocks: Set<Cell>;
  start: Cell;
  dock: Cell;
  patrols: Patrol[];
  /** Fewest turns to the dock without being caught. */
  optimal: number;
  /** Most turns the plan may have. */
  budget: number;
  /** One safe route of `optimal` turns (cells after each turn). */
  solution: Cell[];
}

export const rc = (size: number, c: Cell) => ({ r: Math.floor(c / size), c: c % size });
export const cellOf = (size: number, r: number, c: number) => r * size + c;

export function neighbours(size: number, cell: Cell): Cell[] {
  const { r, c } = rc(size, cell);
  const out: Cell[] = [];
  if (r > 0) out.push(cell - size);
  if (r < size - 1) out.push(cell + size);
  if (c > 0) out.push(cell - 1);
  if (c < size - 1) out.push(cell + 1);
  return out;
}

/* ---------- patrols ---------- */

export const cycleLength = (p: Patrol) => (p.kind === 'loop' ? p.route.length : Math.max(1, 2 * (p.route.length - 1)));

/** A patrol's cell at turn t. */
export function patrolAt(p: Patrol, t: number): Cell {
  const n = p.route.length;
  const i = (p.phase + t) % cycleLength(p);
  if (p.kind === 'loop') return p.route[i];
  return p.route[i < n ? i : 2 * (n - 1) - i];
}

/** Caught on the turn that took the boat from `from` to `to` (turn t-1 → t)? */
export function caughtAt(patrols: readonly Patrol[], from: Cell, to: Cell, t: number): number {
  for (let i = 0; i < patrols.length; i++) {
    const now = patrolAt(patrols[i], t);
    const before = patrolAt(patrols[i], t - 1);
    if (now === to || (now === from && before === to)) return i;
  }
  return -1;
}

/* ---------- solver ---------- */

/** Fewest turns from start to dock without being caught (waits allowed), or null within `maxTurns`. */
export function solve(p: Pick<Puzzle, 'size' | 'rocks' | 'start' | 'dock' | 'patrols'>, maxTurns: number): Cell[] | null {
  const prev: Map<number, number>[] = [new Map([[p.start, -1]])];
  for (let t = 0; t < maxTurns; t++) {
    const next = new Map<number, number>();
    for (const from of prev[t].keys()) {
      for (const to of [from, ...neighbours(p.size, from)]) {
        if (p.rocks.has(to) || next.has(to)) continue;
        if (caughtAt(p.patrols, from, to, t + 1) >= 0) continue;
        next.set(to, from);
      }
    }
    prev.push(next);
    if (next.has(p.dock)) {
      const path: Cell[] = [];
      for (let tt = t + 1, cur = p.dock; tt > 0; tt--) {
        path.push(cur);
        cur = prev[tt].get(cur)!;
      }
      return path.reverse();
    }
    if (!next.size) return null;
  }
  return null;
}

/** Shortest route ignoring patrols (one of them, deterministic). */
export function plainRoute(p: Pick<Puzzle, 'size' | 'rocks' | 'start' | 'dock'>): Cell[] | null {
  const prev = new Map<Cell, Cell>([[p.start, -1]]);
  let q = [p.start];
  while (q.length) {
    const nq: Cell[] = [];
    for (const a of q)
      for (const b of neighbours(p.size, a))
        if (!p.rocks.has(b) && !prev.has(b)) {
          prev.set(b, a);
          nq.push(b);
        }
    q = nq;
  }
  if (!prev.has(p.dock)) return null;
  const path: Cell[] = [];
  for (let c = p.dock; c !== p.start; c = prev.get(c)!) path.push(c);
  return path.reverse();
}

/* ---------- playing a plan ---------- */

export type SimResult =
  | { kind: 'docked'; turns: number }
  /** `headOn`: the boat and the patrol swapped cells, rather than ending on the same one. */
  | { kind: 'caught'; turn: number; by: number; at: Cell; headOn: boolean }
  | { kind: 'short'; turns: number };

/** Plays a plan (the cell after each turn) against the patrols. */
export function simulate(p: Puzzle, plan: readonly Cell[]): SimResult {
  let from = p.start;
  for (let t = 1; t <= plan.length; t++) {
    const to = plan[t - 1];
    const by = caughtAt(p.patrols, from, to, t);
    if (by >= 0) return { kind: 'caught', turn: t, by, at: to, headOn: patrolAt(p.patrols[by], t) !== to };
    if (to === p.dock) return { kind: 'docked', turns: t };
    from = to;
  }
  return { kind: 'short', turns: plan.length };
}

/** Whether `to` can be added to a plan ending at `from` (a step to open water, or a wait). */
export function canStep(p: Puzzle, plan: readonly Cell[], to: Cell): boolean {
  const from = plan.length ? plan[plan.length - 1] : p.start;
  if (from === p.dock || plan.length >= p.budget || p.rocks.has(to)) return false;
  return to === from || neighbours(p.size, from).includes(to);
}

/* ---------- generating ---------- */

function makeLine(size: number, through: Cell, rocks: Set<Cell>, avoid: Set<Cell>, rng: Rng): Cell[] | null {
  const { r, c } = rc(size, through);
  const horizontal = rng() < 0.5;
  const len = 3 + Math.floor(rng() * 3);
  const startOff = Math.floor(rng() * len);
  const cells: Cell[] = [];
  for (let k = 0; k < len; k++) {
    const rr = horizontal ? r : r - startOff + k;
    const cc = horizontal ? c - startOff + k : c;
    if (rr < 0 || cc < 0 || rr >= size || cc >= size) return null;
    const cell = cellOf(size, rr, cc);
    if (rocks.has(cell) || avoid.has(cell)) return null;
    cells.push(cell);
  }
  return cells;
}

function makeLoop(size: number, through: Cell, rocks: Set<Cell>, avoid: Set<Cell>, rng: Rng): Cell[] | null {
  const { r, c } = rc(size, through);
  const w = 2 + Math.floor(rng() * 2);
  const h = 2;
  const r0 = r - Math.floor(rng() * h);
  const c0 = c - Math.floor(rng() * w);
  const ring: [number, number][] = [];
  for (let k = 0; k < w; k++) ring.push([r0, c0 + k]);
  for (let k = 1; k < h; k++) ring.push([r0 + k, c0 + w - 1]);
  for (let k = w - 2; k >= 0; k--) ring.push([r0 + h - 1, c0 + k]);
  for (let k = h - 2; k >= 1; k--) ring.push([r0 + k, c0]);
  const cells: Cell[] = [];
  for (const [rr, cc] of ring) {
    if (rr < 0 || cc < 0 || rr >= size || cc >= size) return null;
    const cell = cellOf(size, rr, cc);
    if (rocks.has(cell) || avoid.has(cell)) return null;
    cells.push(cell);
  }
  return rng() < 0.5 ? cells : [cells[0], ...cells.slice(1).reverse()];
}

export function createPuzzle(settings: HarborRouteSettings, rng: Rng = seededRng(Date.now())): Puzzle {
  const size = GRID[settings.size];
  const maxTurns = size * 4;
  for (;;) {
    const start = cellOf(size, Math.floor(rng() * size), 0);
    const dock = cellOf(size, Math.floor(rng() * size), size - 1);
    const rocks = new Set<Cell>();
    const all = shuffle(
      Array.from({ length: size * size }, (_, i) => i),
      rng,
    );
    for (const c of all) {
      if (rocks.size >= Math.round(size * size * ROCK_SHARE)) break;
      if (c !== start && c !== dock && !neighbours(size, start).includes(c) && !neighbours(size, dock).includes(c)) rocks.add(c);
    }
    const plain = plainRoute({ size, rocks, start, dock });
    if (!plain || plain.length < size - 1) continue;
    // Patrols cross the plain route somewhere in its middle, and keep clear of the start and dock.
    const avoid = new Set([start, dock, ...neighbours(size, start), ...neighbours(size, dock)]);
    const patrols: Patrol[] = [];
    const middle = plain.slice(1, -1);
    for (let tries = 0; patrols.length < settings.patrols && tries < 60; tries++) {
      const through = middle[Math.floor(rng() * middle.length)] ?? plain[0];
      const loop = rng() < 0.35;
      const route = loop ? makeLoop(size, through, rocks, avoid, rng) : makeLine(size, through, rocks, avoid, rng);
      // Each patrol keeps to its own water, so none hides behind another.
      if (!route || route.some((c) => patrols.some((q) => q.route.includes(c)))) continue;
      const pat: Patrol = { kind: loop ? 'loop' : 'line', route, phase: 0 };
      pat.phase = Math.floor(rng() * cycleLength(pat));
      patrols.push(pat);
    }
    if (patrols.length < settings.patrols) continue;
    const base = { size, rocks, start, dock, patrols };
    // The plain shortest route has to be caught, so the patrols matter.
    if (simulate({ ...base, optimal: 0, budget: maxTurns, solution: [] }, plain).kind !== 'caught') continue;
    const solution = solve(base, maxTurns);
    if (!solution) continue;
    return { ...base, optimal: solution.length, budget: solution.length + EXTRA_MOVES[settings.moves], solution };
  }
}

export function createSet(settings: HarborRouteSettings, rng: Rng = seededRng(Date.now())): Puzzle[] {
  return Array.from({ length: PUZZLES_PER_GAME }, () => createPuzzle(settings, rng));
}
