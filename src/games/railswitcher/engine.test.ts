import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { createGame, flip, isOver, makeNetwork, makeTree, OPEN_AT_START, openTimes, pointOn, routeEnd, SPAWN_MS, spawnGap, step, summarize, trainSpeed, type RsState } from './engine';
import { DEFAULT_SETTINGS, STATION_COUNTS } from './settings';

const game = (stations = 5, seed = 1) => createGame({ ...DEFAULT_SETTINGS, stations }, seededRng(seed));

/** Runs the round in frame-sized steps, letting `act` flip switches before each step. */
function play(s: RsState, frameMs: number, act?: (s: RsState) => RsState) {
  const rng = seededRng(99);
  const events = [];
  while (!isOver(s)) {
    if (act) s = act(s);
    const r = step(s, frameMs, rng);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}

/** A perfect dispatcher: each switch serves the train that reaches it next (trains in order, lead first). */
function perfect(s: RsState): RsState {
  const claimed = new Set<number>();
  for (const t of s.trains) {
    const target = s.net.stations.find((st) => s.net.nodes[st].color === t.color)!;
    for (let id = t.edge; s.net.nodes[id].kind === 'switch'; ) {
      const nd = s.net.nodes[id];
      const want = containsStation(s, nd.children![0], target) ? 0 : 1;
      if (claimed.has(id)) break;
      claimed.add(id);
      if (s.setting[id] !== want) s = flip(s, id);
      id = nd.children![want];
    }
  }
  return s;
}
function containsStation(s: RsState, id: number, target: number): boolean {
  const nd = s.net.nodes[id];
  return nd.kind === 'station' ? id === target : containsStation(s, nd.children![0], target) || containsStation(s, nd.children![1], target);
}

describe('network', () => {
  it('builds a branching tree with one station per setting and n − 1 switches', () => {
    for (const n of STATION_COUNTS)
      for (let seed = 1; seed <= 10; seed++) {
        const nodes = makeTree(n, seededRng(seed));
        expect(nodes.filter((x) => x.kind === 'station')).toHaveLength(n);
        expect(nodes.filter((x) => x.kind === 'switch')).toHaveLength(n - 1);
        const net = makeNetwork(n, seededRng(seed));
        expect(new Set(net.stations.map((id) => net.nodes[id].color)).size).toBe(n);
        expect(net.switches).toHaveLength(n - 1);
        for (const e of net.edges) expect(e.length).toBeGreaterThan(0);
      }
  });
  it('lays stations down the right edge with switches between their branches', () => {
    const net = makeNetwork(6, seededRng(2));
    const ys = net.stations.map((id) => net.nodes[id].y);
    expect([...ys].sort((a, b) => a - b)).toEqual(ys);
    for (const id of net.switches) {
      const nd = net.nodes[id];
      const [a, b] = nd.children!.map((c) => net.nodes[c]);
      expect(nd.y).toBeGreaterThan(Math.min(a.y, b.y));
      expect(nd.y).toBeLessThan(Math.max(a.y, b.y));
      expect(a.x).toBeGreaterThan(nd.x);
    }
  });
  it('finds points along a track', () => {
    const net = makeNetwork(4, seededRng(3));
    const e = net.edges[net.stations[0]];
    expect(pointOn(e, 0)).toEqual(e.points[0]);
    expect(pointOn(e, e.length + 5)).toEqual(e.points[e.points.length - 1]);
  });
});

describe('switches and routing', () => {
  it('flips a switch and changes where a train would end', () => {
    const s = game(4);
    const root = s.net.root;
    const before = routeEnd(s, root);
    const after = routeEnd(flip(s, root), root);
    expect(after).not.toBe(before);
    expect(flip(flip(s, root), root).setting).toEqual(s.setting);
    expect(flip(s, s.net.stations[0])).toBe(s);
  });
  it('sends trains where the switches point when they get there', () => {
    let s = game(3, 5);
    const r = step(s, 1300, seededRng(1));
    s = r.state;
    expect(r.events.some((e) => e.kind === 'spawn')).toBe(true);
    const end = routeEnd(s, s.trains[0].edge);
    let arrive;
    for (let i = 0; i < 500 && !arrive; i++) {
      const res = step(s, 50, seededRng(1));
      s = res.state;
      arrive = res.events.find((e) => e.kind === 'arrive');
    }
    expect(arrive).toBeDefined();
    if (arrive?.kind === 'arrive') expect(arrive.station).toBe(end);
  });
});

describe('round', () => {
  it('opens stations over time and speeds up', () => {
    const s = game(8);
    expect(s.open).toHaveLength(OPEN_AT_START);
    const times = openTimes(s);
    expect(times).toHaveLength(5);
    expect(times[times.length - 1]).toBeLessThanOrEqual(0.7 * s.durationMs);
    const { s: end, events } = play(s, 100);
    expect(end.open).toHaveLength(8);
    expect(events.filter((e) => e.kind === 'open')).toHaveLength(5);
    expect(trainSpeed(end)).toBeGreaterThan(trainSpeed(s));
    expect(spawnGap(end)).toBeLessThan(spawnGap(s));
    expect(spawnGap(s)).toBeCloseTo(SPAWN_MS[0]);
  });
  it('only sends trains in open colors', () => {
    const { events } = play(game(6, 4), 50);
    const opened = new Set(game(6, 4).open);
    for (const e of events) {
      if (e.kind === 'open') opened.add(e.color);
      if (e.kind === 'spawn') expect(opened.has(e.train.color)).toBe(true);
    }
  });
  it('is driven by time, not by how often it is stepped', () => {
    const a = play(game(5, 7), 20).s;
    const b = play(game(5, 7), 250).s;
    expect(a.spawned).toBe(b.spawned);
    expect(a.delivered + a.wrong).toBe(b.delivered + b.wrong);
  });
  it('lets a perfect dispatcher deliver nearly everything, and an idle one gets many wrong', () => {
    const good = summarize(play(game(5, 8), 50, perfect).s);
    const idle = summarize(play(game(5, 8), 50).s);
    expect(good.wrong).toBe(0);
    expect(good.delivered).toBeGreaterThan(15);
    expect(idle.wrong).toBeGreaterThan(idle.delivered);
  });
});
