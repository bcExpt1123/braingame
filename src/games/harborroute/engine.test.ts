import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { canStep, caughtAt, createPuzzle, createSet, cycleLength, EXTRA_MOVES, neighbours, patrolAt, plainRoute, simulate, solve, type Patrol, type Puzzle } from './engine';
import { DEFAULT_SETTINGS, GRID_SIZES, MOVE_SLACKS, PATROL_COUNTS } from './settings';

const line: Patrol = { kind: 'line', route: [10, 11, 12], phase: 0 };
const loop: Patrol = { kind: 'loop', route: [0, 1, 5, 4], phase: 1 };

/** A 5×5 open harbor, start 10 (row 2, col 0), dock 14 (row 2, col 4). */
function open(patrols: Patrol[], budget = 20): Puzzle {
  return { size: 5, rocks: new Set(), start: 10, dock: 14, patrols, optimal: 4, budget, solution: [] };
}

describe('patrols', () => {
  it('sail back and forth along a line', () => {
    expect([0, 1, 2, 3, 4, 5].map((t) => patrolAt(line, t))).toEqual([10, 11, 12, 11, 10, 11]);
    expect(cycleLength(line)).toBe(4);
  });
  it('sail round a loop from their phase', () => {
    expect([0, 1, 2, 3, 4].map((t) => patrolAt(loop, t))).toEqual([1, 5, 4, 0, 1]);
  });
  it('catch a boat on the same cell or when swapping cells', () => {
    const p: Patrol = { kind: 'line', route: [12, 13], phase: 0 }; // t0 12, t1 13, t2 12
    expect(caughtAt([p], 11, 13, 1)).toBe(0); // lands on it
    expect(caughtAt([p], 13, 12, 2)).toBe(0); // swap: boat 13→12 while patrol 13←12? patrol 13→12 at t2, boat was on 13
    expect(caughtAt([p], 11, 11, 1)).toBe(-1);
  });
});

describe('simulate', () => {
  it('docks, gets caught or falls short', () => {
    expect(simulate(open([]), [11, 12, 13, 14])).toEqual({ kind: 'docked', turns: 4 });
    expect(simulate(open([]), [11, 12])).toEqual({ kind: 'short', turns: 2 });
    const guard: Patrol = { kind: 'line', route: [12, 7], phase: 0 }; // 12 at even turns
    expect(simulate(open([guard]), [11, 12, 13, 14])).toMatchObject({ kind: 'caught', turn: 2, at: 12, headOn: false });
    const oncoming: Patrol = { kind: 'line', route: [12, 11], phase: 0 }; // 12 at t0, 11 at t1
    expect(simulate(open([oncoming]), [11, 12, 13, 14])).toMatchObject({ kind: 'caught', turn: 1, headOn: false });
    expect(simulate(open([{ kind: 'line', route: [11, 10, 9], phase: 0 }]), [11])).toMatchObject({ kind: 'caught', turn: 1, headOn: true });
    expect(simulate(open([guard]), [11, 11, 12, 13, 14]).kind).toBe('docked');
  });
  it('only lets a plan grow by a step or a wait, within the allowance', () => {
    const p = open([], 2);
    expect(canStep(p, [], 11)).toBe(true);
    expect(canStep(p, [], 10)).toBe(true);
    expect(canStep(p, [], 12)).toBe(false);
    expect(canStep(p, [11, 12], 13)).toBe(false);
  });
});

describe('solver', () => {
  it('finds the fewest turns, waiting when it has to', () => {
    expect(solve(open([]), 20)).toEqual([11, 12, 13, 14]);
    const guard: Patrol = { kind: 'line', route: [12, 7], phase: 0 };
    const s = solve(open([guard]), 20)!;
    // Straight through meets the guard on turn 2 and a detour takes 6, so one wait (5 turns) is best.
    expect(s).toHaveLength(5);
    expect(s.filter((c, i) => c === (i ? s[i - 1] : 10))).toHaveLength(1);
    expect(simulate(open([guard]), s).kind).toBe('docked');
  });
  it('returns null when the dock cannot be reached in time', () => {
    expect(solve(open([]), 3)).toBeNull();
  });
});

describe('generated harbors', () => {
  it('always have a safe route within the allowance, and the plain route is caught', () => {
    for (const size of GRID_SIZES)
      for (const patrols of PATROL_COUNTS)
        for (const moves of MOVE_SLACKS) {
          const p = createPuzzle({ size, patrols, moves }, seededRng(patrols * 13 + size.length));
          expect(p.patrols).toHaveLength(patrols);
          expect(simulate(p, p.solution)).toEqual({ kind: 'docked', turns: p.optimal });
          expect(p.budget).toBe(p.optimal + EXTRA_MOVES[moves]);
          expect(simulate(p, plainRoute(p)!).kind).toBe('caught');
          const used = p.patrols.flatMap((q) => q.route);
          expect(new Set(used).size).toBe(used.length);
          for (const pat of p.patrols) {
            expect(pat.route).not.toContain(p.start);
            expect(pat.route).not.toContain(p.dock);
            for (let i = 1; i < pat.route.length; i++) expect(neighbours(p.size, pat.route[i - 1])).toContain(pat.route[i]);
            pat.route.forEach((c) => expect(p.rocks.has(c)).toBe(false));
          }
        }
  });
  it('makes a set of four', () => {
    expect(createSet(DEFAULT_SETTINGS, seededRng(3))).toHaveLength(4);
  });
});
