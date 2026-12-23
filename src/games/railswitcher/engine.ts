import { seededRng, shuffle, type Rng } from '../../core/utils/random';
import type { RailSwitcherSettings, TrainSpeed } from './settings';

/*
 * A rail network shaped like a branching tree: trains come in at the left, every junction is a
 * switch with two ways on, and each branch ends at a colored station on the right. Flip switches so
 * each train reaches the station of its own color. Stations open one by one through the round, and
 * trains come quicker and run faster as it goes on.
 *
 * Pure and time-driven: `step` moves everything by elapsed game time in fixed slices.
 */

export const STATION_COLORS = ['#e03131', '#1971c2', '#2f9e44', '#f08c00', '#9c36b5', '#0c8599', '#d6336c', '#5c940d'];
/** A second cue besides color, so stations and trains can be told apart without it. */
export const STATION_MARKS = ['●', '▲', '■', '◆', '★', '✚', '♥', '⬢'];

export const FIELD_W = 600;
export const ENTRY_X = 16;
export const ROW_H = 56;
/** Track units per second at the start of the round. */
export const SPEED: Record<TrainSpeed, number> = { slow: 42, normal: 56, fast: 74 };
/** Trains run this much faster by the end of the round. */
export const SPEED_RAMP = 0.35;
/** Gap between trains at the start and at the end of the round (at normal speed). */
export const SPAWN_MS: [number, number] = [5600, 2600];
export const FIRST_SPAWN_MS = 1200;
export const OPEN_AT_START = 3;
const SLICE_MS = 20;

export interface RailNode {
  id: number;
  kind: 'switch' | 'station';
  parent: number | null;
  /** Switch: the two ways on, upper first. */
  children: [number, number] | null;
  depth: number;
  x: number;
  y: number;
  /** Station: color index. */
  color: number;
}

export interface Edge {
  /** Track from the parent (or the entry) to this node. */
  points: [number, number][];
  length: number;
}

export interface Network {
  nodes: RailNode[];
  root: number;
  edges: Edge[];
  height: number;
  /** Stations, top to bottom. */
  stations: number[];
  /** Switches, numbered for the keyboard in this order (left to right, top to bottom). */
  switches: number[];
}

export interface Train {
  id: number;
  color: number;
  /** The edge it is on, named by the node it leads to. */
  edge: number;
  dist: number;
}

export interface RsState {
  net: Network;
  /** Which way each switch points: 0 = upper, 1 = lower. */
  setting: Record<number, 0 | 1>;
  trains: Train[];
  /** Colors of the stations open so far, in opening order. */
  open: number[];
  openOrder: number[];
  elapsedMs: number;
  durationMs: number;
  nextSpawnMs: number;
  nextId: number;
  speed: TrainSpeed;
  delivered: number;
  wrong: number;
  /** Trains sent in so far. */
  spawned: number;
}

/* ---------- network ---------- */

/** A random branching tree with `n` stations, splitting the shallower stations first. */
export function makeTree(n: number, rng: Rng): RailNode[] {
  const nodes: RailNode[] = [{ id: 0, kind: 'station', parent: null, children: null, depth: 0, x: 0, y: 0, color: -1 }];
  while (nodes.filter((x) => x.kind === 'station').length < n) {
    const leaves = nodes.filter((x) => x.kind === 'station');
    const minD = Math.min(...leaves.map((l) => l.depth));
    // Mostly split one of the shallowest, sometimes one a level deeper, for varied shapes.
    const pool = leaves.filter((l) => l.depth <= minD + (rng() < 0.3 ? 1 : 0));
    const leaf = pool[Math.floor(rng() * pool.length)];
    const a: RailNode = { id: nodes.length, kind: 'station', parent: leaf.id, children: null, depth: leaf.depth + 1, x: 0, y: 0, color: -1 };
    const b: RailNode = { ...a, id: nodes.length + 1 };
    leaf.kind = 'switch';
    leaf.children = [a.id, b.id];
    nodes.push(a, b);
  }
  return nodes;
}

function polyLength(points: [number, number][]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) len += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return len;
}

/** Stations stacked down the right edge; each switch sits level with the middle of its stations. */
export function layout(nodes: RailNode[], rng: Rng): Network {
  const maxDepth = Math.max(...nodes.map((x) => x.depth));
  const colW = (FIELD_W - ENTRY_X - 90) / (maxDepth + 1);
  const order: number[] = [];
  const walk = (id: number) => {
    const nd = nodes[id];
    if (nd.children) nd.children.forEach(walk);
    else order.push(id);
  };
  walk(0);
  order.forEach((id, i) => {
    nodes[id].y = ROW_H / 2 + i * ROW_H;
    nodes[id].x = FIELD_W - 40;
  });
  const place = (id: number): number => {
    const nd = nodes[id];
    if (nd.children) {
      nd.y = (place(nd.children[0]) + place(nd.children[1])) / 2;
      nd.x = ENTRY_X + colW * (nd.depth + 0.6);
    }
    return nd.y;
  };
  place(0);
  const colors = shuffle(
    order.map((_, i) => i),
    rng,
  );
  order.forEach((id, i) => (nodes[id].color = colors[i]));
  const edges: Edge[] = nodes.map((nd) => {
    const from: [number, number] = nd.parent === null ? [ENTRY_X, nd.y] : [nodes[nd.parent].x, nodes[nd.parent].y];
    const to: [number, number] = [nd.x, nd.y];
    // Leave diagonally, then run level into the next junction or station.
    const dy = Math.abs(to[1] - from[1]);
    const run = Math.min(dy, (to[0] - from[0]) * 0.7);
    const bend: [number, number] = [from[0] + run, to[1]];
    const points: [number, number][] = dy < 0.5 ? [from, to] : [from, bend, to];
    return { points, length: polyLength(points) };
  });
  const switches = nodes
    .filter((x) => x.kind === 'switch')
    .sort((a, b) => a.depth - b.depth || a.y - b.y)
    .map((x) => x.id);
  return { nodes, root: 0, edges, height: order.length * ROW_H, stations: order, switches };
}

export function makeNetwork(n: number, rng: Rng): Network {
  return layout(makeTree(n, rng), rng);
}

/** Point at `dist` along an edge, for drawing. */
export function pointOn(edge: Edge, dist: number): [number, number] {
  let left = Math.max(0, dist);
  for (let i = 1; i < edge.points.length; i++) {
    const [x0, y0] = edge.points[i - 1];
    const [x1, y1] = edge.points[i];
    const seg = Math.hypot(x1 - x0, y1 - y0);
    if (left <= seg) return [x0 + ((x1 - x0) * left) / seg, y0 + ((y1 - y0) * left) / seg];
    left -= seg;
  }
  return edge.points[edge.points.length - 1];
}

/* ---------- round ---------- */

export function createGame(settings: RailSwitcherSettings, rng: Rng = seededRng(Date.now())): RsState {
  const net = makeNetwork(settings.stations, rng);
  const setting: Record<number, 0 | 1> = {};
  for (const id of net.switches) setting[id] = rng() < 0.5 ? 0 : 1;
  const openOrder = shuffle(
    net.stations.map((id) => net.nodes[id].color),
    rng,
  );
  return {
    net,
    setting,
    trains: [],
    open: openOrder.slice(0, Math.min(OPEN_AT_START, openOrder.length)),
    openOrder,
    elapsedMs: 0,
    durationMs: settings.durationSec * 1000,
    nextSpawnMs: FIRST_SPAWN_MS,
    nextId: 0,
    speed: settings.speed,
    delivered: 0,
    wrong: 0,
    spawned: 0,
  };
}

export const progress = (s: RsState) => Math.min(1, s.elapsedMs / s.durationMs);
export const trainSpeed = (s: RsState) => SPEED[s.speed] * (1 + SPEED_RAMP * progress(s));
export function spawnGap(s: RsState): number {
  const base = SPAWN_MS[0] + (SPAWN_MS[1] - SPAWN_MS[0]) * progress(s);
  return base * Math.sqrt(SPEED.normal / SPEED[s.speed]);
}

/** When the k-th extra station opens: spread evenly over the first 70% of the round. */
export function openTimes(s: Pick<RsState, 'openOrder' | 'durationMs'>): number[] {
  const extra = Math.max(0, s.openOrder.length - OPEN_AT_START);
  return Array.from({ length: extra }, (_, k) => Math.round(((k + 1) / (extra + 1)) * 0.7 * s.durationMs));
}

export function flip(s: RsState, id: number): RsState {
  if (!(id in s.setting)) return s;
  return { ...s, setting: { ...s.setting, [id]: s.setting[id] === 0 ? 1 : 0 } };
}

/** Where a train would end up from the start of `edge` with the switches as they are now. */
export function routeEnd(s: Pick<RsState, 'net' | 'setting'>, edge: number): number {
  let id = edge;
  while (s.net.nodes[id].kind === 'switch') id = s.net.nodes[id].children![s.setting[id]];
  return id;
}

export type RsEvent = { kind: 'spawn'; train: Train } | { kind: 'arrive'; train: Train; station: number; correct: boolean } | { kind: 'open'; color: number };

export function step(state: RsState, dtMs: number, rng: Rng = Math.random): { state: RsState; events: RsEvent[] } {
  const events: RsEvent[] = [];
  if (state.elapsedMs >= state.durationMs || dtMs <= 0) return { state, events };
  const s: RsState = { ...state, trains: state.trains.map((t) => ({ ...t })), open: [...state.open] };
  const opens = openTimes(s);
  let left = Math.min(dtMs, s.durationMs - s.elapsedMs);
  while (left > 0) {
    const dt = Math.min(SLICE_MS, left);
    left -= dt;
    s.elapsedMs += dt;
    // Stations open on schedule.
    while (s.open.length < s.openOrder.length && s.elapsedMs >= opens[s.open.length - OPEN_AT_START]) {
      const color = s.openOrder[s.open.length];
      s.open.push(color);
      events.push({ kind: 'open', color });
    }
    // Trains move, taking each switch as it stands when they reach it.
    const move = (trainSpeed(s) * dt) / 1000;
    const still: Train[] = [];
    for (const t of s.trains) {
      t.dist += move;
      let arrived = false;
      while (t.dist >= s.net.edges[t.edge].length) {
        const nd = s.net.nodes[t.edge];
        if (nd.kind === 'station') {
          const correct = nd.color === t.color;
          if (correct) s.delivered++;
          else s.wrong++;
          events.push({ kind: 'arrive', train: t, station: nd.id, correct });
          arrived = true;
          break;
        }
        t.dist -= s.net.edges[t.edge].length;
        t.edge = nd.children![s.setting[nd.id]];
      }
      if (!arrived) still.push(t);
    }
    s.trains = still;
    // A new train, in the color of an open station (not the same as the last one, when there is a choice).
    if (s.elapsedMs >= s.nextSpawnMs) {
      const last = s.trains.length ? s.trains[s.trains.length - 1].color : -1;
      const choices = s.open.length > 1 ? s.open.filter((c) => c !== last) : s.open;
      const train: Train = { id: s.nextId++, color: choices[Math.floor(rng() * choices.length)], edge: s.net.root, dist: 0 };
      s.trains.push(train);
      s.spawned++;
      events.push({ kind: 'spawn', train });
      s.nextSpawnMs = s.elapsedMs + spawnGap(s);
    }
  }
  return { state: s, events };
}

export const isOver = (s: RsState) => s.elapsedMs >= s.durationMs;

export interface Summary {
  delivered: number;
  wrong: number;
  /** Trains still on the tracks at the end (not scored). */
  running: number;
  spawned: number;
}

export const summarize = (s: RsState): Summary => ({ delivered: s.delivered, wrong: s.wrong, running: s.trains.length, spawned: s.spawned });
