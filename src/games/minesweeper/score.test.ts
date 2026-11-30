import { describe, expect, it } from 'vitest';
import { createBoard, neighbors, type MinesweeperState } from './engine';
import { board3BV, computeScore } from './score';

function fromMap(map: string[]): MinesweeperState {
  const rows = map.length;
  const cols = map[0].length;
  const flat = map.join('');
  const mineSet = new Set(flat.split('').flatMap((c, i) => (c === '*' ? [i] : [])));
  const base = createBoard(rows, cols, mineSet.size);
  const cells = base.cells.map((c, i) => ({ ...c, mine: mineSet.has(i) }));
  cells.forEach((c, i) => (c.adj = neighbors(i, rows, cols).filter((n) => mineSet.has(n)).length));
  return { ...base, cells, placed: true };
}

describe('board3BV', () => {
  it('counts one opening for an all-zero area', () => {
    expect(board3BV(fromMap(['....', '....', '...*']))).toBe(1);
  });
  it('counts isolated numbers separately', () => {
    // Mines in the middle column: no zero cells, so each numbered cell is one click.
    expect(board3BV(fromMap(['.*.', '.*.', '.*.']))).toBe(6);
  });
});

describe('minesweeper score', () => {
  const input = { rows: 9, cols: 9, mines: 10, revealedSafe: 71, bv: 30, durationMs: 30_000, won: true };
  it('par speed gives no bonus', () => {
    const s = computeScore(input);
    expect(s.parts.map((p) => p.points)).toEqual([142, 300, 0]);
    expect(s.multiplier?.value).toBe(1.49);
    expect(s.total).toBe(Math.round(442 * 1.49));
  });
  it('faster solves score more, capped', () => {
    expect(computeScore({ ...input, durationMs: 15_000 }).parts[2].points).toBe(300);
    expect(computeScore({ ...input, durationMs: 1_000 }).parts[2].points).toBe(300);
    expect(computeScore({ ...input, durationMs: 600_000 }).parts[2].points).toBe(-150);
  });
  it('a loss only scores the opened cells', () => {
    const s = computeScore({ ...input, won: false, revealedSafe: 20 });
    expect(s.parts).toHaveLength(1);
    expect(s.total).toBe(Math.round(40 * 1.49));
  });
});
