import { describe, expect, it } from 'vitest';
import { chord, createBoard, mineIndices, neighbors, placeMines, reveal, toggleFlag, type MinesweeperState } from './engine';
import { normalizeSettings } from './settings';

/** Builds a placed board from an ASCII map: '*' = mine, '.' = empty. */
function fromMap(map: string[]): MinesweeperState {
  const rows = map.length;
  const cols = map[0].length;
  const mines = map.join('').split('').filter((c) => c === '*').length;
  const base = createBoard(rows, cols, mines);
  const mineSet = new Set(map.join('').split('').flatMap((c, i) => (c === '*' ? [i] : [])));
  const cells = base.cells.map((c, i) => ({ ...c, mine: mineSet.has(i) }));
  cells.forEach((c, i) => (c.adj = neighbors(i, rows, cols).filter((n) => mineSet.has(n)).length));
  return { ...base, cells, placed: true };
}

describe('placeMines / first click', () => {
  it('never puts a mine on the first click or its neighbours, and places the exact count', () => {
    for (let trial = 0; trial < 200; trial++) {
      const s = createBoard(9, 9, 10);
      const first = Math.floor(Math.random() * 81);
      const { state, exploded, placedNow } = reveal(s, first);
      expect(exploded).toBe(false);
      expect(placedNow).toBe(true);
      expect(mineIndices(state)).toHaveLength(10);
      for (const i of [first, ...neighbors(first, 9, 9)]) expect(state.cells[i].mine).toBe(false);
      expect(state.cells[first].adj).toBe(0);
    }
  });
  it('works on dense boards (max mines)', () => {
    const { rows, cols, mines } = normalizeSettings({ preset: 'custom', rows: 5, cols: 5, mines: 999 });
    expect(mines).toBe(16);
    const placed = placeMines(createBoard(rows, cols, mines), 12);
    expect(mineIndices(placed)).toHaveLength(16);
  });
});

describe('reveal', () => {
  it('flood-fills zero areas', () => {
    const s = fromMap(['....*', '.....', '.....', '*....']);
    const { state, opened } = reveal(s, 6); // row 1 col 1, a zero cell
    expect(opened.length).toBeGreaterThan(5);
    expect(state.cells[4].state).not.toBe('revealed');
    expect(state.cells[15].state).not.toBe('revealed');
    expect(state.status).toBe('won');
  });
  it('loses on a mine', () => {
    const s = fromMap(['*..', '...', '...']);
    const r = reveal(s, 0);
    expect(r.exploded).toBe(true);
    expect(r.state.status).toBe('lost');
    expect(r.state.explodedIndex).toBe(0);
    expect(reveal(r.state, 8).opened).toHaveLength(0);
  });
  it('wins when every safe cell is open and flags all mines', () => {
    const s = fromMap(['*.', '..']);
    let st = reveal(s, 1).state;
    st = reveal(st, 2).state;
    expect(st.status).toBe('playing');
    st = reveal(st, 3).state;
    expect(st.status).toBe('won');
    expect(st.cells[0].state).toBe('flagged');
  });
  it('does not reveal flagged cells', () => {
    const s = fromMap(['*..', '...', '...']);
    const flagged = toggleFlag(s, 1).state;
    expect(reveal(flagged, 1).opened).toHaveLength(0);
  });
});

describe('flags and chording', () => {
  it('toggles flags and counts them', () => {
    const s = fromMap(['*..', '...', '...']);
    const a = toggleFlag(s, 0);
    expect(a.flagged).toBe(true);
    expect(a.state.flags).toBe(1);
    const b = toggleFlag(a.state, 0);
    expect(b.flagged).toBe(false);
    expect(b.state.flags).toBe(0);
  });
  it('chords when flags match the number', () => {
    const s = fromMap(['*..', '...', '..*']);
    let st = reveal(s, 4).state; // centre shows 2
    expect(st.cells[4].adj).toBe(2);
    expect(chord(st, 4).opened).toHaveLength(0); // no flags yet
    st = toggleFlag(st, 0).state;
    st = toggleFlag(st, 8).state;
    const r = chord(st, 4);
    expect(r.exploded).toBe(false);
    expect(r.opened.length).toBe(6);
    expect(r.state.status).toBe('won');
  });
  it('explodes when a flag is wrong', () => {
    const s = fromMap(['*..', '...', '...']);
    let st = reveal(s, 4).state; // shows 1
    st = toggleFlag(st, 1).state; // wrong flag
    const r = chord(st, 4);
    expect(r.exploded).toBe(true);
    expect(r.state.status).toBe('lost');
  });
});
