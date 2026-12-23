import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { allPorts, deflect, judge, makeRound, pointsFor, samePort, summarize, trace, type Board, type Bumper } from './engine';

/** A board from rows of text: "/" and "\" are bumpers, "." is empty. */
function board(rows: string[]): Board {
  return { size: rows.length, cells: rows.join('').split('').map((ch) => (ch === '.' ? null : (ch as Bumper))) };
}

describe('deflect', () => {
  it('turns the ball 90° the way the bumper slopes', () => {
    // "/" : right → up, up → right, left → down, down → left.
    expect(deflect('/', 0, 1)).toEqual([-1, -0]);
    expect(deflect('/', -1, 0)).toEqual([-0, 1]);
    expect(deflect('/', 1, 0)).toEqual([-0, -1]);
    // "\" : right → down, down → right, up → left.
    expect(deflect('\\', 0, 1)).toEqual([1, 0]);
    expect(deflect('\\', 1, 0)).toEqual([0, 1]);
    expect(deflect('\\', -1, 0)).toEqual([0, -1]);
  });
});

describe('trace', () => {
  it('goes straight across an empty board', () => {
    const t = trace(board(['....', '....', '....', '....']), { side: 'left', index: 2 });
    expect(t.exit).toEqual({ side: 'right', index: 2 });
    expect(t.cells).toHaveLength(4);
    expect(t.bounces).toEqual([]);
  });
  it('follows bounces off several bumpers', () => {
    const b = board(['....', '.\\./', '....', './..']);
    // From the left on row 1: "\" at (1,1) turns it down, "/" at (3,1) turns it left, out on the left at row 3.
    const t = trace(b, { side: 'left', index: 1 });
    expect(t.bounces).toEqual([
      { r: 1, c: 1 },
      { r: 3, c: 1 },
    ]);
    expect(t.exit).toEqual({ side: 'left', index: 3 });
    // From the top in column 3: "/" at (1,3) turns it left, then "\" at (1,1) turns it up, out at the top of column 1.
    expect(trace(b, { side: 'top', index: 3 }).exit).toEqual({ side: 'top', index: 1 });
  });
  it('is reversible and never leaves by the gate it came in', () => {
    const rng = seededRng(11);
    for (let k = 0; k < 40; k++) {
      const { board: b } = makeRound(4 + (k % 4), 3 + (k % 4) * 2, rng);
      for (const p of allPorts(b.size)) {
        const t = trace(b, p);
        expect(samePort(t.exit, p)).toBe(false);
        expect(samePort(trace(b, t.exit).exit, p)).toBe(true);
      }
    }
  });
});

describe('makeRound', () => {
  it('places the bumpers asked for and picks a gate whose path bounces', () => {
    const rng = seededRng(5);
    for (const [size, bumpers] of [[4, 3], [5, 5], [6, 7], [7, 9]]) {
      for (let k = 0; k < 30; k++) {
        const r = makeRound(size, bumpers, rng);
        expect(r.board.cells.filter(Boolean)).toHaveLength(bumpers);
        expect(r.trace).toEqual(trace(r.board, r.entry));
        const most = Math.max(...allPorts(size).map((p) => trace(r.board, p).bounces.length));
        expect(r.trace.bounces.length).toBeGreaterThanOrEqual(Math.min(3, most));
        expect(r.trace.bounces.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('judge and summarize', () => {
  it('scores a right exit by bumpers and bounces and groups results by bounces', () => {
    const r = makeRound(5, 5, seededRng(2));
    const right = judge(r, r.trace.exit, 5, 1234.4);
    expect(right).toMatchObject({ correct: true, rtMs: 1234, points: pointsFor(5, r.trace.bounces.length) });
    expect(pointsFor(5, 3)).toBe(50);
    const wrongPort = allPorts(5).find((p) => !samePort(p, r.trace.exit) && !samePort(p, r.entry))!;
    const wrong = judge(r, wrongPort, 5, 900);
    expect(wrong).toMatchObject({ correct: false, points: 0 });
    const s = summarize([
      { ...right, bounces: 1 },
      { ...wrong, bounces: 1 },
      { ...right, bounces: 5 },
    ]);
    expect(s).toMatchObject({ rounds: 3, correct: 2, accuracy: 67 });
    expect(s.byBounces).toEqual([
      { label: '1', right: 1, total: 2 },
      { label: '4+', right: 1, total: 1 },
    ]);
  });
});
