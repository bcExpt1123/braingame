import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  absCells,
  clampAt,
  coverage,
  createPuzzle,
  createSet,
  cut,
  fitsBox,
  flip,
  isSolved,
  key,
  makeOutline,
  maxPiece,
  MIN_PIECE,
  normalize,
  orientations,
  OUTLINE,
  rotate,
  sameShape,
  startPlacements,
  turn,
  type Cell,
  type Placement,
  type Puzzle,
} from './engine';
import { DEFAULT_SETTINGS, OUTLINE_SIZES, PIECE_COUNTS, TURNINGS } from './settings';

const L: Cell[] = [
  [0, 0],
  [0, 1],
  [0, 2],
  [1, 2],
];

const solvedPlacements = (p: Puzzle): Placement[] => p.solution.map((s) => ({ id: s.id, cells: s.cells, at: s.at }));

describe('shapes', () => {
  it('rotates four times and flips twice back to the start', () => {
    expect(sameShape(rotate(rotate(rotate(rotate(L)))), L)).toBe(true);
    expect(sameShape(flip(flip(L)), L)).toBe(true);
    expect(sameShape(rotate(L), L)).toBe(false);
  });
  it('counts distinct orientations', () => {
    expect(orientations(L, false)).toHaveLength(4);
    expect(orientations(L, true)).toHaveLength(8);
    expect(orientations([[0, 0], [1, 0], [0, 1], [1, 1]], true)).toHaveLength(1);
  });
});

describe('outline and cutting', () => {
  it('grows outlines of the right size with no holes, inside the box', () => {
    for (const sz of OUTLINE_SIZES)
      for (let seed = 1; seed <= 20; seed++) {
        const o = makeOutline(sz, seededRng(seed));
        expect(o).toHaveLength(OUTLINE[sz].cells);
        expect(Math.max(...o.map((c) => c[0]))).toBeLessThan(OUTLINE[sz].w);
        expect(new Set(o.map(([x, y]) => key(x, y))).size).toBe(o.length);
      }
  });
  it('cuts into connected pieces that cover the outline exactly', () => {
    const o = makeOutline('large', seededRng(3));
    let parts: Cell[][] | null = null;
    for (let seed = 1; !parts; seed++) parts = cut(o, 6, seededRng(seed));
    expect(parts).toHaveLength(6);
    const all = parts.flat().map(([x, y]) => key(x, y));
    expect(new Set(all).size).toBe(o.length);
    expect(all.length).toBe(o.length);
    for (const p of parts) expect(p.length).toBeGreaterThanOrEqual(MIN_PIECE);
  });
  it('builds a solvable puzzle for every setting', () => {
    for (const sz of OUTLINE_SIZES)
      for (const n of PIECE_COUNTS)
        for (const turning of TURNINGS) {
          const p = createPuzzle({ size: sz, pieces: n, turning }, seededRng(n * 7 + sz.length));
          expect(p.pieces).toHaveLength(n);
          expect(isSolved(p, solvedPlacements(p))).toBe(true);
          for (const pc of p.pieces) {
            expect(pc.cells.length).toBeLessThanOrEqual(maxPiece(p.outline.length, n));
            const sol = p.solution[pc.id].cells;
            const can = orientations(sol, turning === 'flip');
            expect(can.some((o) => sameShape(o, pc.cells))).toBe(true);
            if (turning === 'none') expect(sameShape(pc.cells, sol)).toBe(true);
          }
        }
  });
  it('hands out turned pieces when turning is on', () => {
    const p = createPuzzle({ ...DEFAULT_SETTINGS, pieces: 6, turning: 'rotate' }, seededRng(11));
    const turned = p.pieces.filter((pc) => !sameShape(pc.cells, p.solution[pc.id].cells));
    expect(turned.length).toBeGreaterThan(0);
    expect(createSet(DEFAULT_SETTINGS, seededRng(2))).toHaveLength(3);
  });
});

describe('placing', () => {
  const p = createPuzzle(DEFAULT_SETTINGS, seededRng(5));
  it('starts with every piece in the tray', () => {
    const pl = startPlacements(p);
    expect(pl.every((x) => x.at === null)).toBe(true);
    expect(isSolved(p, pl)).toBe(false);
    expect(coverage(p, pl).empty).toBe(p.outline.length);
  });
  it('spots overlaps, cells outside and gaps', () => {
    const pl = solvedPlacements(p);
    const moved = pl.map((x, i) => (i === 0 ? { ...x, at: pl[1].at } : x));
    const c = coverage(p, moved);
    expect(isSolved(p, moved)).toBe(false);
    expect(c.overlaps.size + c.outside.size + c.empty).toBeGreaterThan(0);
  });
  it('keeps pieces inside the box when moved or turned', () => {
    const long: Cell[] = normalize([[0, 0], [1, 0], [2, 0]]);
    expect(clampAt(p, long, [p.w, -2])).toEqual([p.w - 3, 0]);
    expect(fitsBox(p, long, [p.w - 2, 0])).toBe(false);
    const pl: Placement = { id: 0, cells: long, at: [p.w - 3, p.h - 1] };
    const t = turn(p, pl, 'rotate');
    expect(fitsBox(p, t.cells, t.at!)).toBe(true);
    expect(absCells(t)).toHaveLength(3);
  });
});
