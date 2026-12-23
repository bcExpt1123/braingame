import { seededRng, shuffle, type Rng } from '../../core/utils/random';
import type { MosaicFillSettings, OutlineSize } from './settings';

/*
 * An outline made of grid cells is cut into connected pieces, so a solution always exists. The
 * pieces are handed out (turned and mirrored, if the settings allow) and the player moves them back
 * into the outline. Solved when the pieces cover every outline cell exactly once.
 */

export type Cell = readonly [number, number];

/** Bounding box and cell count of each outline size. */
export const OUTLINE: Record<OutlineSize, { w: number; h: number; cells: number }> = {
  small: { w: 5, h: 4, cells: 16 },
  medium: { w: 6, h: 5, cells: 23 },
  large: { w: 7, h: 6, cells: 31 },
};
export const MIN_PIECE = 2;
export const MAX_PIECE = 7;
/** Largest piece allowed: usually 7 cells, more when few pieces share a big outline. */
export const maxPiece = (cells: number, pieces: number) => Math.max(MAX_PIECE, Math.ceil(cells / pieces) + 2);
export const PUZZLES_PER_GAME = 3;

export const key = (x: number, y: number) => y * 100 + x;
const N4: Cell[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/* ---------- shapes ---------- */

export function normalize(cells: readonly Cell[]): Cell[] {
  const mx = Math.min(...cells.map((c) => c[0]));
  const my = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my] as Cell).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}

/** A quarter turn clockwise. */
export const rotate = (cells: readonly Cell[]) => normalize(cells.map(([x, y]) => [-y, x] as Cell));
/** A mirror image, left to right. */
export const flip = (cells: readonly Cell[]) => normalize(cells.map(([x, y]) => [-x, y] as Cell));

export const sameShape = (a: readonly Cell[], b: readonly Cell[]) => {
  const na = normalize(a);
  const nb = normalize(b);
  return na.length === nb.length && na.every((c, i) => c[0] === nb[i][0] && c[1] === nb[i][1]);
};

/** Every orientation reachable with the allowed moves. */
export function orientations(cells: readonly Cell[], withFlip: boolean): Cell[][] {
  const out: Cell[][] = [];
  let cur = normalize(cells);
  for (let f = 0; f < (withFlip ? 2 : 1); f++) {
    for (let r = 0; r < 4; r++) {
      if (!out.some((o) => sameShape(o, cur))) out.push(cur);
      cur = rotate(cur);
    }
    cur = flip(cur);
  }
  return out;
}

export const size = (cells: readonly Cell[]) => ({ w: Math.max(...cells.map((c) => c[0])) + 1, h: Math.max(...cells.map((c) => c[1])) + 1 });

function isConnected(cells: readonly Cell[]): boolean {
  if (!cells.length) return false;
  const set = new Set(cells.map(([x, y]) => key(x, y)));
  const seen = new Set([key(...cells[0])]);
  const stack = [cells[0]];
  while (stack.length) {
    const [x, y] = stack.pop()!;
    for (const [dx, dy] of N4) {
      const k = key(x + dx, y + dy);
      if (set.has(k) && !seen.has(k)) seen.add(k), stack.push([x + dx, y + dy]);
    }
  }
  return seen.size === set.size;
}

/* ---------- outline ---------- */

/** True when some empty cell inside the box can't reach the edge. */
function hasHole(cells: readonly Cell[], w: number, h: number): boolean {
  const filled = new Set(cells.map(([x, y]) => key(x, y)));
  const seen = new Set<number>();
  const stack: Cell[] = [];
  for (let x = -1; x <= w; x++) stack.push([x, -1], [x, h]);
  for (let y = 0; y < h; y++) stack.push([-1, y], [w, y]);
  while (stack.length) {
    const [x, y] = stack.pop()!;
    const k = key(x, y);
    if (x < -1 || y < -1 || x > w || y > h || seen.has(k) || filled.has(k)) continue;
    seen.add(k);
    for (const [dx, dy] of N4) stack.push([x + dx, y + dy]);
  }
  return seen.size + filled.size < (w + 2) * (h + 2);
}

/** Grows a blob from the middle of the box, one neighbouring cell at a time, with no holes. */
export function makeOutline(sz: OutlineSize, rng: Rng): Cell[] {
  const { w, h, cells: n } = OUTLINE[sz];
  for (;;) {
    const start: Cell = [Math.floor(w / 2), Math.floor(h / 2)];
    const cells: Cell[] = [start];
    const set = new Set([key(...start)]);
    while (cells.length < n) {
      const frontier: Cell[] = [];
      for (const [x, y] of cells)
        for (const [dx, dy] of N4) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < w && ny < h && !set.has(key(nx, ny))) frontier.push([nx, ny]);
        }
      const c = frontier[Math.floor(rng() * frontier.length)];
      set.add(key(...c));
      cells.push(c);
    }
    const norm = normalize(cells);
    const s = size(norm);
    if (!hasHole(norm, s.w, s.h)) return norm;
  }
}

/* ---------- cutting ---------- */

/**
 * Cuts the outline into `k` connected pieces by growing them from spread-out seeds, smallest first.
 * Returns null when a piece ends up too small or too big (the caller tries again).
 */
export function cut(outline: readonly Cell[], k: number, rng: Rng): Cell[][] | null {
  const owner = new Map<number, number>();
  const cellsOf: Cell[][] = [];
  // Seeds: first random, then each as far as possible from the others (with a little randomness).
  const all = shuffle(outline, rng);
  const seeds: Cell[] = [all[0]];
  while (seeds.length < k) {
    let best: Cell | null = null;
    let bestD = -1;
    for (const c of all) {
      if (seeds.some((s) => s[0] === c[0] && s[1] === c[1])) continue;
      const d = Math.min(...seeds.map((s) => Math.abs(s[0] - c[0]) + Math.abs(s[1] - c[1]))) + rng() * 0.9;
      if (d > bestD) (bestD = d), (best = c);
    }
    seeds.push(best!);
  }
  seeds.forEach((s, i) => {
    owner.set(key(...s), i);
    cellsOf.push([s]);
  });
  const inside = new Set(outline.map(([x, y]) => key(x, y)));
  for (let guard = 0; owner.size < outline.length && guard < 10000; guard++) {
    // The smallest piece that can still grow takes a random free neighbour.
    const order = cellsOf.map((c, i) => [c.length + rng() * 0.5, i] as const).sort((a, b) => a[0] - b[0]);
    let grown = false;
    for (const [, i] of order) {
      const options: Cell[] = [];
      for (const [x, y] of cellsOf[i])
        for (const [dx, dy] of N4) {
          const kk = key(x + dx, y + dy);
          if (inside.has(kk) && !owner.has(kk)) options.push([x + dx, y + dy]);
        }
      if (!options.length) continue;
      const c = options[Math.floor(rng() * options.length)];
      owner.set(key(...c), i);
      cellsOf[i].push(c);
      grown = true;
      break;
    }
    if (!grown) return null;
  }
  const most = maxPiece(outline.length, k);
  if (cellsOf.some((c) => c.length < MIN_PIECE || c.length > most || !isConnected(c))) return null;
  return cellsOf;
}

/* ---------- puzzles ---------- */

export interface Piece {
  id: number;
  /** The shape as handed out (normalized). */
  cells: Cell[];
}

export interface Puzzle {
  w: number;
  h: number;
  outline: Cell[];
  pieces: Piece[];
  /** Where each piece goes, in the orientation that fits there. */
  solution: { id: number; at: Cell; cells: Cell[] }[];
}

export function createPuzzle(settings: MosaicFillSettings, rng: Rng = seededRng(Date.now())): Puzzle {
  for (;;) {
    const outline = makeOutline(settings.size, rng);
    const parts = cut(outline, settings.pieces, rng);
    if (!parts) continue;
    const { w, h } = size(outline);
    const order = shuffle(
      parts.map((_, i) => i),
      rng,
    );
    const solution = order.map((pi, id) => {
      const norm = normalize(parts[pi]);
      const mx = Math.min(...parts[pi].map((c) => c[0]));
      const my = Math.min(...parts[pi].map((c) => c[1]));
      return { id, at: [mx, my] as Cell, cells: norm };
    });
    const pieces = solution.map(({ id, cells }) => {
      if (settings.turning === 'none') return { id, cells };
      const opts = orientations(cells, settings.turning === 'flip');
      // Hand it out turned (when it has more than one look), so it has to be turned back.
      const turned = opts.length > 1 ? opts.slice(1) : opts;
      return { id, cells: turned[Math.floor(rng() * turned.length)] };
    });
    return { w, h, outline, pieces, solution };
  }
}

export function createSet(settings: MosaicFillSettings, rng: Rng = seededRng(Date.now())): Puzzle[] {
  return Array.from({ length: PUZZLES_PER_GAME }, () => createPuzzle(settings, rng));
}

/* ---------- placing ---------- */

export interface Placement {
  id: number;
  /** Current orientation. */
  cells: Cell[];
  /** Top-left on the board, or null while in the tray. */
  at: Cell | null;
}

export const startPlacements = (p: Puzzle): Placement[] => p.pieces.map((pc) => ({ id: pc.id, cells: pc.cells, at: null }));

export const absCells = (pl: Placement): Cell[] => (pl.at ? pl.cells.map(([x, y]) => [x + pl.at![0], y + pl.at![1]] as Cell) : []);

/** Keeps a piece inside the board box, sliding it back in when it hangs over an edge. */
export function clampAt(p: Puzzle, cells: readonly Cell[], at: Cell): Cell {
  const s = size(cells);
  return [Math.max(0, Math.min(p.w - s.w, at[0])), Math.max(0, Math.min(p.h - s.h, at[1]))];
}

export const fitsBox = (p: Puzzle, cells: readonly Cell[], at: Cell) => {
  const s = size(cells);
  return at[0] >= 0 && at[1] >= 0 && at[0] + s.w <= p.w && at[1] + s.h <= p.h;
};

export function turn(p: Puzzle, pl: Placement, how: 'rotate' | 'flip'): Placement {
  const cells = how === 'rotate' ? rotate(pl.cells) : flip(pl.cells);
  return { ...pl, cells, at: pl.at ? clampAt(p, cells, pl.at) : null };
}

export interface Coverage {
  /** Outline cells covered once. */
  filled: number;
  /** Cell keys covered by more than one piece. */
  overlaps: Set<number>;
  /** Cell keys covered outside the outline. */
  outside: Set<number>;
  /** Outline cells left empty. */
  empty: number;
}

export function coverage(p: Puzzle, placements: readonly Placement[]): Coverage {
  const inside = new Set(p.outline.map(([x, y]) => key(x, y)));
  const count = new Map<number, number>();
  for (const pl of placements) for (const [x, y] of absCells(pl)) count.set(key(x, y), (count.get(key(x, y)) ?? 0) + 1);
  const overlaps = new Set<number>();
  const outside = new Set<number>();
  let filled = 0;
  for (const [k, n] of count) {
    if (n > 1) overlaps.add(k);
    if (!inside.has(k)) outside.add(k);
    else if (n === 1) filled++;
  }
  const empty = [...inside].filter((k) => !count.has(k)).length;
  return { filled, overlaps, outside, empty };
}

export function isSolved(p: Puzzle, placements: readonly Placement[]): boolean {
  if (placements.some((pl) => !pl.at)) return false;
  const c = coverage(p, placements);
  return c.empty === 0 && c.overlaps.size === 0 && c.outside.size === 0;
}
