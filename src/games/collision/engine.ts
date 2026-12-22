import { type Rng } from '../../core/utils/random';
import { CROSS_SEC, type CollisionSettings } from './settings';

/** The board is 100 × 100 units. */
export const SIZE = 100;
export const RADIUS = 3.5;
/** Two walkers closer than this have collided. */
export const HIT_DIST = RADIUS * 2;
/** A tap stops a walker this long. */
export const HOLD_MS = 1500;
/** One more walker is wanted every this many ms, up to {@link EXTRA_MAX} more than at the start. */
export const GROW_MS = 20000;
export const EXTRA_MAX = 4;
/** Wait at least this long between two new walkers. */
export const SPAWN_GAP_MS = 900;
/** Simulation step: the same at any frame rate. */
export const STEP_MS = 20;
/** Entry points stay this far from the corners. */
const MARGIN = 12;
/** A new walker enters at least this far from every walker on the board. */
const SAFE_ENTRY = 16;
/** Paths closer than this to a near-parallel path are refused (head-on or tailgating can't be fixed by a pause). */
const PARALLEL_GAP = 10;

export const COLORS = ['#4f6bed', '#e0573a', '#14a37f', '#c43da0', '#d4a017', '#2a9fd6', '#8b5cf6', '#ea7a2a'] as const;

export interface Point {
  x: number;
  y: number;
}

export interface Walker {
  id: number;
  x: number;
  y: number;
  from: Point;
  to: Point;
  /** Unit direction. */
  dx: number;
  dy: number;
  color: string;
  /** Time left in a tap's pause, ms. */
  heldMs: number;
}

export interface Flash {
  kind: 'exit' | 'bump';
  x: number;
  y: number;
  atMs: number;
}

export interface CollisionState {
  walkers: Walker[];
  nextId: number;
  playedMs: number;
  /** Time not yet simulated (less than one step). */
  carryMs: number;
  spawnWaitMs: number;
  exits: number;
  collisions: number;
  holds: number;
  /** Recent exits and bumps, for the board to draw. */
  flashes: Flash[];
}

export type CollisionEvent =
  | { type: 'exit'; id: number; atMs: number }
  | { type: 'collision'; a: number; b: number; x: number; y: number; atMs: number }
  | { type: 'spawn'; id: number; atMs: number };

export function speedOf(s: Pick<CollisionSettings, 'speed'>): number {
  return SIZE / (CROSS_SEC[s.speed] * 1000);
}

/** Walkers wanted on the board at a moment in the game. */
export function targetCount(s: Pick<CollisionSettings, 'start'>, playedMs: number): number {
  return s.start + Math.min(EXTRA_MAX, Math.floor(playedMs / GROW_MS));
}

function cross(ax: number, ay: number, bx: number, by: number): number {
  return ax * by - ay * bx;
}

/** Do segments p1–p2 and p3–p4 cross? */
export function segmentsCross(p1: Point, p2: Point, p3: Point, p4: Point): boolean {
  const d1 = cross(p4.x - p3.x, p4.y - p3.y, p1.x - p3.x, p1.y - p3.y);
  const d2 = cross(p4.x - p3.x, p4.y - p3.y, p2.x - p3.x, p2.y - p3.y);
  const d3 = cross(p2.x - p1.x, p2.y - p1.y, p3.x - p1.x, p3.y - p1.y);
  const d4 = cross(p2.x - p1.x, p2.y - p1.y, p4.x - p1.x, p4.y - p1.y);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

function pointSegDist(p: Point, a: Point, b: Point): number {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const len2 = vx * vx + vy * vy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / len2));
  return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy));
}

export function segmentDist(p1: Point, p2: Point, p3: Point, p4: Point): number {
  if (segmentsCross(p1, p2, p3, p4)) return 0;
  return Math.min(pointSegDist(p1, p3, p4), pointSegDist(p2, p3, p4), pointSegDist(p3, p1, p2), pointSegDist(p4, p1, p2));
}

/** A random path from one edge straight across to the opposite edge. */
function randomPath(rng: Rng): { from: Point; to: Point } {
  const edge = Math.floor(rng() * 4);
  const a = MARGIN + rng() * (SIZE - 2 * MARGIN);
  const b = MARGIN + rng() * (SIZE - 2 * MARGIN);
  switch (edge) {
    case 0:
      return { from: { x: 0, y: a }, to: { x: SIZE, y: b } };
    case 1:
      return { from: { x: SIZE, y: a }, to: { x: 0, y: b } };
    case 2:
      return { from: { x: a, y: 0 }, to: { x: b, y: SIZE } };
    default:
      return { from: { x: a, y: SIZE }, to: { x: b, y: 0 } };
  }
}

/** Can a walker on this path share the board with these walkers? */
export function pathAllowed(from: Point, to: Point, walkers: readonly Walker[]): boolean {
  const len = Math.hypot(to.x - from.x, to.y - from.y);
  const dx = (to.x - from.x) / len;
  const dy = (to.y - from.y) / len;
  for (const w of walkers) {
    if (Math.hypot(w.x - from.x, w.y - from.y) < SAFE_ENTRY) return false;
    const parallel = Math.abs(cross(dx, dy, w.dx, w.dy)) < 0.4;
    if (parallel && segmentDist(from, to, w, w.to) < PARALLEL_GAP) return false;
  }
  return true;
}

/**
 * Picks a path for a new walker: one that crosses the path ahead of a walker already on the board
 * when possible, so there is something to watch. Returns null if no safe path turns up.
 */
export function choosePath(walkers: readonly Walker[], rng: Rng): { from: Point; to: Point } | null {
  let fallback: { from: Point; to: Point } | null = null;
  for (let i = 0; i < 30; i++) {
    const p = randomPath(rng);
    if (!pathAllowed(p.from, p.to, walkers)) continue;
    if (walkers.length === 0 || walkers.some((w) => segmentsCross(p.from, p.to, w, w.to))) return p;
    fallback ??= p;
  }
  return fallback;
}

function makeWalker(id: number, from: Point, to: Point): Walker {
  const len = Math.hypot(to.x - from.x, to.y - from.y);
  return { id, x: from.x, y: from.y, from, to, dx: (to.x - from.x) / len, dy: (to.y - from.y) / len, color: COLORS[id % COLORS.length], heldMs: 0 };
}

export function createGame(): CollisionState {
  return { walkers: [], nextId: 0, playedMs: 0, carryMs: 0, spawnWaitMs: 0, exits: 0, collisions: 0, holds: 0, flashes: [] };
}

/** Runs one fixed step. */
function step(s: CollisionState, settings: CollisionSettings, rng: Rng, events: CollisionEvent[]): CollisionState {
  const playedMs = s.playedMs + STEP_MS;
  const v = speedOf(settings) * STEP_MS;
  let walkers = s.walkers.map((w) => {
    if (w.heldMs > 0) return { ...w, heldMs: Math.max(0, w.heldMs - STEP_MS) };
    return { ...w, x: w.x + w.dx * v, y: w.y + w.dy * v };
  });
  let { exits, collisions, nextId, spawnWaitMs } = s;
  let flashes = s.flashes.filter((f) => playedMs - f.atMs < 900);
  // Exits: past the far edge point.
  walkers = walkers.filter((w) => {
    const done = (w.x - w.to.x) * w.dx + (w.y - w.to.y) * w.dy >= 0;
    if (done) {
      exits++;
      events.push({ type: 'exit', id: w.id, atMs: playedMs });
      flashes = [...flashes, { kind: 'exit', x: w.to.x, y: w.to.y, atMs: playedMs }];
    }
    return !done;
  });
  // Collisions: both walkers leave the board.
  const gone = new Set<number>();
  for (let i = 0; i < walkers.length; i++)
    for (let j = i + 1; j < walkers.length; j++) {
      const a = walkers[i];
      const b = walkers[j];
      if (gone.has(a.id) || gone.has(b.id)) continue;
      if (Math.hypot(a.x - b.x, a.y - b.y) < HIT_DIST) {
        gone.add(a.id);
        gone.add(b.id);
        collisions++;
        const x = (a.x + b.x) / 2;
        const y = (a.y + b.y) / 2;
        events.push({ type: 'collision', a: a.id, b: b.id, x, y, atMs: playedMs });
        flashes = [...flashes, { kind: 'bump', x, y, atMs: playedMs }];
      }
    }
  if (gone.size) walkers = walkers.filter((w) => !gone.has(w.id));
  // New walkers, one at a time.
  spawnWaitMs = Math.max(0, spawnWaitMs - STEP_MS);
  if (spawnWaitMs === 0 && walkers.length < targetCount(settings, playedMs)) {
    const p = choosePath(walkers, rng);
    if (p) {
      walkers = [...walkers, makeWalker(nextId, p.from, p.to)];
      events.push({ type: 'spawn', id: nextId, atMs: playedMs });
      nextId++;
      spawnWaitMs = SPAWN_GAP_MS;
    }
  }
  return { ...s, walkers, playedMs, exits, collisions, nextId, spawnWaitMs, flashes };
}

/** Moves the game forward by `dt` ms in fixed steps, stopping at the end of the round. */
export function advance(s: CollisionState, dtMs: number, settings: CollisionSettings, rng: Rng = Math.random): { state: CollisionState; events: CollisionEvent[] } {
  const events: CollisionEvent[] = [];
  const endMs = settings.lengthSec * 1000;
  let cur = { ...s, carryMs: s.carryMs + Math.max(0, dtMs) };
  while (cur.carryMs >= STEP_MS && cur.playedMs < endMs) {
    cur = step({ ...cur, carryMs: cur.carryMs - STEP_MS }, settings, rng, events);
  }
  return { state: cur, events };
}

export function isOver(s: CollisionState, settings: CollisionSettings): boolean {
  return s.playedMs >= settings.lengthSec * 1000;
}

/** Stops a walker for {@link HOLD_MS}. Tapping a stopped walker starts its pause again. */
export function hold(s: CollisionState, id: number): CollisionState {
  if (!s.walkers.some((w) => w.id === id)) return s;
  return { ...s, holds: s.holds + 1, walkers: s.walkers.map((w) => (w.id === id ? { ...w, heldMs: HOLD_MS } : w)) };
}

export interface CollisionSummary {
  exits: number;
  collisions: number;
  holds: number;
  /** Walkers that left the board safely, % of those that left at all. */
  safeRate: number;
}

export function summarize(s: CollisionState): CollisionSummary {
  const left = s.exits + s.collisions * 2;
  return { exits: s.exits, collisions: s.collisions, holds: s.holds, safeRate: left ? Math.round((s.exits / left) * 100) : 100 };
}
