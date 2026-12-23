import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { budgetFor, createPuzzle, createSet, distancesFrom, fuelLeft, isSolved, isStuck, makeRoads, move, neighbourToward, solve, startDrive, undo, type Drive, type Puzzle } from './engine';
import { DEFAULT_SETTINGS, type PickupRouteSettings } from './settings';

/** A 4×1 street: 0 - 1 - 2 - 3, home at 0. */
function street(items: number[], capacity: number, budget = 99): Puzzle {
  const adj = [[1], [0, 2], [1, 3], [2]];
  const sol = solve({ adj, home: 0, items, capacity })!;
  return { w: 4, h: 1, adj, home: 0, items, capacity, optimal: sol.cost, budget, solution: sol.path };
}

function drive(p: Puzzle, path: number[]): Drive {
  let d = startDrive(p);
  for (const to of path) {
    const r = move(p, d, to);
    if (!r) throw new Error(`cannot move to ${to}`);
    d = r.drive;
  }
  return d;
}

describe('solver', () => {
  it('finds the shortest round trip with room for everything', () => {
    expect(street([1, 3], 0).optimal).toBe(6);
  });
  it('needs extra trips when the van is small', () => {
    // Capacity 1: the near item loads on the way out and must go home first: 0→1→0, then 0→3→0.
    expect(street([1, 3], 1).optimal).toBe(2 + 6);
  });
  it('agrees with the game rules on random maps, and its route stays within budget', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const s: PickupRouteSettings = { size: (['small', 'medium', 'large'] as const)[seed % 3], items: 2 + (seed % 5), capacity: [1, 2, 3, 0][seed % 4], slack: 'tight' };
      const p = createPuzzle(s, seededRng(seed));
      expect(p.budget).toBe(p.optimal);
      const d = drive(p, p.solution);
      expect(isSolved(p, d)).toBe(true);
      expect(fuelLeft(p, d)).toBe(0);
    }
  });
});

describe('maps', () => {
  it('keeps every junction reachable after removing roads', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const adj = makeRoads(6, 6, seededRng(seed));
      expect(distancesFrom(adj, 0).every((d) => d < Infinity)).toBe(true);
      const roads = adj.reduce((n, a) => n + a.length, 0) / 2;
      expect(roads).toBeLessThan(60);
    }
  });
  it('places items apart from home and each other', () => {
    const p = createPuzzle({ ...DEFAULT_SETTINGS, items: 6, size: 'large' }, seededRng(4));
    const dist = distancesFrom(p.adj, p.home);
    expect(new Set(p.items).size).toBe(6);
    expect(p.items.every((i) => dist[i] >= 2)).toBe(true);
  });
  it('sets the budget from the slack', () => {
    expect(budgetFor(20, 'tight')).toBe(20);
    expect(budgetFor(20, 'normal')).toBe(23);
    expect(budgetFor(20, 'roomy')).toBe(26);
    expect(createSet(DEFAULT_SETTINGS, seededRng(1))).toHaveLength(5);
  });
});

describe('driving', () => {
  it('loads items that fit, unloads at home and uses fuel', () => {
    const p = street([1, 2], 1);
    let r = move(p, startDrive(p), 1)!;
    expect(r.loaded).toEqual([0]);
    r = move(p, r.drive, 2)!;
    expect(r.loaded).toEqual([]); // full
    r = move(p, r.drive, 1)!;
    r = move(p, r.drive, 0)!;
    expect(r.unloaded).toEqual([0]);
    expect(r.drive).toMatchObject({ delivered: 1, carried: 0, fuelUsed: 4 });
  });
  it('refuses roads that are not there, and stops when out of fuel or done', () => {
    const p = street([1], 0, 2);
    expect(move(p, startDrive(p), 2)).toBeNull();
    let d = drive(p, [1, 2]);
    expect(isStuck(p, d)).toBe(true);
    expect(move(p, d, 1)).toBeNull();
    d = drive(street([1], 0, 2), [1, 0]);
    expect(isSolved(street([1], 0, 2), d)).toBe(true);
  });
  it('undoes a move, loads and all', () => {
    const p = street([1], 0);
    const d = drive(p, [1]);
    expect(undo(d)).toMatchObject({ pos: 0, carried: 0, fuelUsed: 0 });
    expect(undo(startDrive(p))).toBeNull();
  });
  it('finds a neighbour by arrow direction only along a road', () => {
    const p = createPuzzle(DEFAULT_SETTINGS, seededRng(8));
    for (let id = 0; id < p.adj.length; id++)
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const to = neighbourToward(p, id, dx, dy);
        if (to !== null) expect(p.adj[id]).toContain(to);
      }
  });
});
