import { seededRng, shuffle, type Rng } from '../../core/utils/random';
import type { MapSize, PickupRouteSettings, Slack } from './settings';

/*
 * A road map on a grid of junctions, some roads missing. A van starts at home with a fuel budget;
 * every road driven costs 1 fuel. Driving onto an item loads it if the van has room; driving home
 * unloads everything. Bring every item home before the fuel runs out.
 *
 * The solver searches the real game rules (position, items on board, items home) breadth first,
 * so the budget it sets is always reachable, automatic loading included.
 */

export const GRID: Record<MapSize, { w: number; h: number }> = { small: { w: 4, h: 4 }, medium: { w: 5, h: 5 }, large: { w: 6, h: 6 } };
/** Extra fuel on top of the shortest route, as a share of it. */
export const SLACK_SHARE: Record<Slack, number> = { tight: 0, normal: 0.15, roomy: 0.3 };
/** Share of roads removed from the full grid (the map always stays connected). */
export const REMOVE_SHARE = 0.28;
export const PUZZLES_PER_GAME = 5;

export interface Puzzle {
  w: number;
  h: number;
  /** Neighbours of each junction (id = y * w + x). */
  adj: number[][];
  home: number;
  /** Junction of each item. */
  items: number[];
  /** Most items the van holds at once; 0 = no limit. */
  capacity: number;
  /** Fewest moves that bring every item home. */
  optimal: number;
  budget: number;
  /** One shortest route, as the junctions driven to. */
  solution: number[];
}

export interface Drive {
  pos: number;
  /** Bitmask of items in the van. */
  carried: number;
  /** Bitmask of items brought home. */
  delivered: number;
  fuelUsed: number;
  /** Earlier drives, for undo. */
  history: Omit<Drive, 'history'>[];
}

export const bits = (m: number) => {
  let n = 0;
  for (let x = m; x; x &= x - 1) n++;
  return n;
};

export const allMask = (p: Pick<Puzzle, 'items'>) => (1 << p.items.length) - 1;
export const xy = (p: Pick<Puzzle, 'w'>, id: number) => ({ x: id % p.w, y: Math.floor(id / p.w) });

/* ---------- moving ---------- */

/** The state after arriving at `node`: load what fits, unload at home. */
function arrive(p: Pick<Puzzle, 'home' | 'items' | 'capacity'>, node: number, carried: number, delivered: number): { carried: number; delivered: number; loaded: number[]; unloaded: number[] } {
  const loaded: number[] = [];
  p.items.forEach((at, i) => {
    const bit = 1 << i;
    if (at === node && !(carried & bit) && !(delivered & bit) && (p.capacity === 0 || bits(carried) < p.capacity)) {
      carried |= bit;
      loaded.push(i);
    }
  });
  const unloaded: number[] = [];
  if (node === p.home && carried) {
    p.items.forEach((_, i) => carried & (1 << i) && unloaded.push(i));
    delivered |= carried;
    carried = 0;
  }
  return { carried, delivered, loaded, unloaded };
}

export function startDrive(p: Puzzle): Drive {
  return { pos: p.home, carried: 0, delivered: 0, fuelUsed: 0, history: [] };
}

export const fuelLeft = (p: Puzzle, d: Drive) => p.budget - d.fuelUsed;
export const isSolved = (p: Puzzle, d: Drive) => d.delivered === allMask(p);
export const isStuck = (p: Puzzle, d: Drive) => !isSolved(p, d) && fuelLeft(p, d) <= 0;

export type MoveResult = { drive: Drive; loaded: number[]; unloaded: number[] } | null;

/** Drives one road to a neighbouring junction, or returns null if that isn't allowed. */
export function move(p: Puzzle, d: Drive, to: number): MoveResult {
  if (isSolved(p, d) || fuelLeft(p, d) <= 0 || !p.adj[d.pos].includes(to)) return null;
  const a = arrive(p, to, d.carried, d.delivered);
  const { history, ...prev } = d;
  return { drive: { pos: to, carried: a.carried, delivered: a.delivered, fuelUsed: d.fuelUsed + 1, history: [...history, prev] }, loaded: a.loaded, unloaded: a.unloaded };
}

export function undo(d: Drive): Drive | null {
  if (!d.history.length) return null;
  const prev = d.history[d.history.length - 1];
  return { ...prev, history: d.history.slice(0, -1) };
}

/** The neighbour in an arrow direction, if there is a road that way. */
export function neighbourToward(p: Puzzle, from: number, dx: number, dy: number): number | null {
  const { x, y } = xy(p, from);
  const nx = x + dx;
  const ny = y + dy;
  if (nx < 0 || ny < 0 || nx >= p.w || ny >= p.h) return null;
  const to = ny * p.w + nx;
  return p.adj[from].includes(to) ? to : null;
}

/* ---------- solver ---------- */

/** Breadth-first search over (junction, in van, home) with the game's own rules. */
export function solve(p: Pick<Puzzle, 'adj' | 'home' | 'items' | 'capacity'>): { cost: number; path: number[] } | null {
  const k = p.items.length;
  const full = (1 << k) - 1;
  const key = (node: number, c: number, dl: number) => (node * (1 << k) + c) * (1 << k) + dl;
  const start = arrive(p, p.home, 0, 0);
  const startKey = key(p.home, start.carried, start.delivered);
  const prev = new Map<number, number>([[startKey, -1]]);
  let frontier = [startKey];
  for (let cost = 0; frontier.length; cost++) {
    const next: number[] = [];
    for (const s of frontier) {
      const dl = s % (1 << k);
      const c = Math.floor(s / (1 << k)) % (1 << k);
      const node = Math.floor(s / (1 << k) / (1 << k));
      if (dl === full) {
        const path: number[] = [];
        for (let cur = s; prev.get(cur)! !== -1; cur = prev.get(cur)!) path.push(Math.floor(cur / (1 << k) / (1 << k)));
        return { cost, path: path.reverse() };
      }
      for (const to of p.adj[node]) {
        const a = arrive(p, to, c, dl);
        const nk = key(to, a.carried, a.delivered);
        if (!prev.has(nk)) {
          prev.set(nk, s);
          next.push(nk);
        }
      }
    }
    frontier = next;
  }
  return null;
}

/* ---------- maps ---------- */

function fullGrid(w: number, h: number): [number, number][] {
  const edges: [number, number][] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const id = y * w + x;
      if (x + 1 < w) edges.push([id, id + 1]);
      if (y + 1 < h) edges.push([id, id + w]);
    }
  return edges;
}

function toAdj(n: number, edges: [number, number][]): number[][] {
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  return adj;
}

function connected(n: number, adj: number[][]): boolean {
  const seen = new Set([0]);
  const stack = [0];
  while (stack.length) for (const to of adj[stack.pop()!]) if (!seen.has(to)) seen.add(to), stack.push(to);
  return seen.size === n;
}

export function distancesFrom(adj: number[][], from: number): number[] {
  const d = Array(adj.length).fill(Infinity);
  d[from] = 0;
  let q = [from];
  while (q.length) {
    const nq: number[] = [];
    for (const a of q) for (const b of adj[a]) if (d[b] === Infinity) (d[b] = d[a] + 1), nq.push(b);
    q = nq;
  }
  return d;
}

/** Removes roads at random while every junction stays reachable. */
export function makeRoads(w: number, h: number, rng: Rng): number[][] {
  const n = w * h;
  let edges = fullGrid(w, h);
  const target = Math.round(edges.length * (1 - REMOVE_SHARE));
  for (const e of shuffle(edges, rng)) {
    if (edges.length <= target) break;
    const without = edges.filter((x) => x !== e);
    // Keep every junction on at least one road and the whole map in one piece.
    const adj = toAdj(n, without);
    if (adj.every((a) => a.length > 0) && connected(n, adj)) edges = without;
  }
  return toAdj(n, edges);
}

export function budgetFor(optimal: number, slack: Slack): number {
  return optimal + Math.ceil(optimal * SLACK_SHARE[slack]);
}

export function createPuzzle(settings: PickupRouteSettings, rng: Rng = seededRng(Date.now())): Puzzle {
  const { w, h } = GRID[settings.size];
  for (;;) {
    const adj = makeRoads(w, h, rng);
    const home = Math.floor(rng() * w * h);
    const dist = distancesFrom(adj, home);
    // Items at least two roads from home, on separate junctions.
    const spots = shuffle(
      adj.map((_, i) => i).filter((i) => dist[i] >= 2),
      rng,
    );
    if (spots.length < settings.items) continue;
    const items = spots.slice(0, settings.items);
    const base = { adj, home, items, capacity: settings.capacity };
    const sol = solve(base);
    if (!sol) continue;
    return { w, h, ...base, optimal: sol.cost, budget: budgetFor(sol.cost, settings.slack), solution: sol.path };
  }
}

export function createSet(settings: PickupRouteSettings, rng: Rng = seededRng(Date.now())): Puzzle[] {
  return Array.from({ length: PUZZLES_PER_GAME }, () => createPuzzle(settings, rng));
}
