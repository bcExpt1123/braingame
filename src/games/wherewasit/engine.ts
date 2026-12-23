import { pickUnique, shuffle, type Rng } from '../../core/utils/random';
import { OBJECTS, type ObjectId } from './Objects';
import { MAX_OBJECTS, MIN_OBJECTS, type Layout } from './settings';

/** The field is 100 × 70 units. */
export const FIELD_W = 100;
export const FIELD_H = 70;
export const COLS = 5;
export const ROWS = 4;
export const CELL_W = FIELD_W / COLS;
export const CELL_H = FIELD_H / ROWS;

export interface Point {
  x: number;
  y: number;
}

export const cellCenter = (cell: number): Point => ({ x: (cell % COLS) * CELL_W + CELL_W / 2, y: Math.floor(cell / COLS) * CELL_H + CELL_H / 2 });

/** The grid cell under a point (clamped to the field). */
export function cellAt(p: Point): number {
  const c = Math.min(COLS - 1, Math.max(0, Math.floor(p.x / CELL_W)));
  const r = Math.min(ROWS - 1, Math.max(0, Math.floor(p.y / CELL_H)));
  return r * COLS + c;
}

/** Free placement keeps objects this far from the edge, and this far apart. */
export const EDGE = 8;
export const MIN_GAP = 17;

export const clampPoint = (p: Point): Point => ({ x: Math.min(FIELD_W - EDGE, Math.max(EDGE, p.x)), y: Math.min(FIELD_H - EDGE, Math.max(EDGE, p.y)) });
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export interface Placed {
  id: ObjectId;
  /** Grid layout: the cell. */
  cell: number;
  /** Where the object is (the cell's center in grid layout). */
  at: Point;
}

/** Spreads `count` points over the field, each at least MIN_GAP from the others. */
export function freeSpots(count: number, rng: Rng = Math.random): Point[] {
  for (let attempt = 0; attempt < 200; attempt++) {
    const pts: Point[] = [];
    for (let tries = 0; tries < 400 && pts.length < count; tries++) {
      const p = { x: EDGE + rng() * (FIELD_W - 2 * EDGE), y: EDGE + rng() * (FIELD_H - 2 * EDGE) };
      if (pts.every((q) => distance(p, q) >= MIN_GAP)) pts.push(p);
    }
    if (pts.length === count) return pts;
  }
  // Fall back to grid centers, which are always far enough apart.
  return pickUnique(
    Array.from({ length: COLS * ROWS }, (_, i) => cellCenter(i)),
    count,
    rng,
  );
}

/** Deals a round: `count` different objects in different spots. */
export function dealRound(count: number, layout: Layout, rng: Rng = Math.random): Placed[] {
  const n = Math.min(MAX_OBJECTS, Math.max(MIN_OBJECTS, count));
  const ids = pickUnique([...OBJECTS], n, rng);
  if (layout === 'grid') {
    const cells = pickUnique(
      Array.from({ length: COLS * ROWS }, (_, i) => i),
      n,
      rng,
    );
    return ids.map((id, i) => ({ id, cell: cells[i], at: cellCenter(cells[i]) }));
  }
  const spots = freeSpots(n, rng);
  return ids.map((id, i) => ({ id, cell: cellAt(spots[i]), at: spots[i] }));
}

/** The order objects wait in the tray: shuffled, so the tray gives no hint. */
export const trayOrder = (round: readonly Placed[], rng: Rng = Math.random): ObjectId[] => shuffle(round.map((p) => p.id), rng);

// ---------- judging ----------

/** Free placement: full points within this distance of the spot… */
export const NEAR = 6;
/** …falling to nothing at this distance. */
export const FAR = 25;
export const POINTS_PER_OBJECT = 10;

/** Points for one object: grid, all or nothing; free, by how close it is. */
export function objectPoints(layout: Layout, truth: Placed, guess: Point, guessCell: number): number {
  if (layout === 'grid') return guessCell === truth.cell ? POINTS_PER_OBJECT : 0;
  const d = distance(truth.at, guess);
  if (d <= NEAR) return POINTS_PER_OBJECT;
  if (d >= FAR) return 0;
  return Math.round((POINTS_PER_OBJECT * (FAR - d)) / (FAR - NEAR));
}

/** A free-placement object counts as in the right place with at least 7 of its 10 points (within about 12 units). */
export const RIGHT_POINTS = 7;
export const isRight = (layout: Layout, points: number) => (layout === 'grid' ? points === POINTS_PER_OBJECT : points >= RIGHT_POINTS);

/** More objects make each one count for more: ×0.85 for 3 up to ×1.3 for 12. */
export const countMultiplier = (count: number) => Math.round((0.7 + 0.05 * count) * 100) / 100;

export interface ObjectResult {
  id: ObjectId;
  truth: Point;
  guess: Point;
  points: number;
  right: boolean;
}

export interface RoundResult {
  count: number;
  objects: ObjectResult[];
  right: number;
  /** Points for the round, with the count multiplier. */
  points: number;
}

export function judgeRound(layout: Layout, truth: readonly Placed[], guesses: Record<string, { at: Point; cell: number }>): RoundResult {
  const objects = truth.map((t) => {
    const g = guesses[t.id] ?? { at: { x: -100, y: -100 }, cell: -1 };
    const points = objectPoints(layout, t, g.at, g.cell);
    return { id: t.id, truth: t.at, guess: g.at, points, right: isRight(layout, points) };
  });
  const raw = objects.reduce((s, o) => s + o.points, 0);
  return { count: truth.length, objects, right: objects.filter((o) => o.right).length, points: Math.round(raw * countMultiplier(truth.length)) };
}

/** All right: one more object. One wrong: same. More wrong: one fewer. */
export function nextCount(count: number, right: number): number {
  const wrong = count - right;
  if (wrong === 0) return Math.min(MAX_OBJECTS, count + 1);
  if (wrong >= 2) return Math.max(MIN_OBJECTS, count - 1);
  return count;
}

export interface WhereSummary {
  rounds: number;
  right: number;
  placed: number;
  points: number;
  /** Most objects in a round with every one right; 0 if none. */
  bestPerfect: number;
}

export function summarize(results: readonly RoundResult[]): WhereSummary {
  return {
    rounds: results.length,
    right: results.reduce((s, r) => s + r.right, 0),
    placed: results.reduce((s, r) => s + r.count, 0),
    points: results.reduce((s, r) => s + r.points, 0),
    bestPerfect: results.reduce((m, r) => (r.right === r.count ? Math.max(m, r.count) : m), 0),
  };
}
