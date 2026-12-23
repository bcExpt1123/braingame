import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { brokenClues, clueText, holds, isSolved, makePuzzle, permutations, solutions, spots, summarize, trueClues, ALL_TYPES, BASIC_TYPES, type Clue } from './engine';

const name = (i: number) => 'ABCDEFG'[i];

describe('clues', () => {
  // Lineup A C B D: spots A0 C1 B2 D3.
  const lineup = [0, 2, 1, 3];
  const at = spots(lineup);
  const yes = (c: Clue) => holds(c, at, 4);
  it('check each kind against a lineup', () => {
    expect(yes({ type: 'left', a: 0, b: 3 })).toBe(true);
    expect(yes({ type: 'left', a: 3, b: 0 })).toBe(false);
    expect(yes({ type: 'before', a: 2, b: 1 })).toBe(true);
    expect(yes({ type: 'before', a: 1, b: 2 })).toBe(false);
    expect(yes({ type: 'next', a: 1, b: 3 })).toBe(true);
    expect(yes({ type: 'notnext', a: 0, b: 1 })).toBe(true);
    expect(yes({ type: 'between', a: 1, b: 0, c: 3 })).toBe(true);
    expect(yes({ type: 'between', a: 0, b: 1, c: 3 })).toBe(false);
    expect(yes({ type: 'pos', a: 1, k: 2 })).toBe(true);
    expect(yes({ type: 'end', a: 3 })).toBe(true);
    expect(yes({ type: 'notend', a: 2 })).toBe(true);
    expect(yes({ type: 'notend', a: 0 })).toBe(false);
  });
  it('lists only true clues of the types asked for', () => {
    const cs = trueClues(lineup, BASIC_TYPES);
    expect(cs.every((c) => yes(c))).toBe(true);
    expect(new Set(cs.map((c) => c.type))).toEqual(new Set(BASIC_TYPES));
    expect(trueClues(lineup, ALL_TYPES).every((c) => yes(c))).toBe(true);
  });
  it('reads as plain sentences', () => {
    expect(clueText({ type: 'pos', a: 0, k: 0 }, 5, name)).toBe('A is first');
    expect(clueText({ type: 'pos', a: 0, k: 4 }, 5, name)).toBe('A is last');
    expect(clueText({ type: 'pos', a: 0, k: 1 }, 5, name)).toBe('A is 2nd from the left');
    expect(clueText({ type: 'notend', a: 2 }, 5, name)).toBe('C is not at either end');
  });
});

describe('makePuzzle', () => {
  it('always has exactly one solution, and every clue is needed', () => {
    const rng = seededRng(42);
    for (const n of [3, 4, 5, 6, 7]) {
      const all = permutations(n);
      for (const set of ['basic', 'all'] as const) {
        for (let k = 0; k < (n === 7 ? 6 : 15); k++) {
          const p = makePuzzle(n, set, rng);
          const sols = solutions(p.clues, n, all);
          expect(sols).toEqual([p.solution]);
          const allowed = set === 'basic' ? BASIC_TYPES : ALL_TYPES;
          expect(p.clues.every((c) => allowed.includes(c.type))).toBe(true);
          for (let i = 0; i < p.clues.length; i++) {
            const without = p.clues.filter((_, j) => j !== i);
            expect(solutions(without, n, all).length).toBeGreaterThan(1);
          }
        }
      }
    }
  });
  it('uses spot-giving clues sparingly', () => {
    const rng = seededRng(9);
    let pos = 0;
    let total = 0;
    for (let k = 0; k < 40; k++) {
      const p = makePuzzle(5, 'all', rng);
      pos += p.clues.filter((c) => c.type === 'pos').length;
      total += p.clues.length;
    }
    expect(pos / total).toBeLessThan(0.15);
  });
});

describe('checking', () => {
  it('lists broken clues and spots the answer', () => {
    const p = makePuzzle(5, 'all', seededRng(3));
    expect(brokenClues(p, p.solution)).toEqual([]);
    expect(isSolved(p, p.solution)).toBe(true);
    const wrong = [...p.solution].reverse();
    expect(brokenClues(p, wrong).length).toBeGreaterThan(0);
    expect(isSolved(p, wrong)).toBe(false);
  });
  it('summarizes results', () => {
    expect(summarize([{ solved: true, wrongChecks: 1, timeMs: 30000, clues: 5 }, { solved: false, wrongChecks: 2, timeMs: 9000, clues: 6 }, { solved: true, wrongChecks: 0, timeMs: 10000, clues: 4 }])).toEqual({ solved: 2, puzzles: 3, wrongChecks: 3, medianMs: 20000 });
  });
});
