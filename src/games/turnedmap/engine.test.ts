import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  cellDistance,
  createGame,
  currentItem,
  currentRound,
  KINDS,
  makeAngles,
  makeItems,
  MIN_ANY_ANGLE,
  nextRound,
  place,
  rerollRound,
  studyMs,
  summarize,
  type TurnedMapState,
} from './engine';
import { normalizeSettings } from './settings';

const settings = normalizeSettings({ items: 4, grid: 5, rotation: 'quarter', rounds: 6 });

/** Answers every item of the current round, right ones first, `wrong` of them wrong (on free cells). */
function playRound(state: TurnedMapState, wrong = 0) {
  const round = currentRound(state)!;
  const g = state.grid;
  const used = new Set(round.items.map((it) => it.cell.row * g + it.cell.col));
  const free = Array.from({ length: g * g }, (_, i) => i).filter((i) => !used.has(i));
  let r = { state, done: false } as ReturnType<typeof place>;
  round.order.forEach((itemIndex, k) => {
    const item = round.items[itemIndex];
    const cell = k < round.order.length - wrong ? item.cell : { row: Math.floor(free[k] / g), col: free[k] % g };
    r = place(r.state, cell);
  });
  return r;
}

describe('turned map settings', () => {
  it('fills defaults and drops bad values', () => {
    expect(normalizeSettings({ items: 9, grid: 7, rotation: 'sideways', rounds: 3 })).toEqual({ items: 4, grid: 5, rotation: 'quarter', rounds: 10 });
    expect(normalizeSettings({ items: '8', grid: 6, rotation: 'any', rounds: 15 })).toEqual({ items: 8, grid: 6, rotation: 'any', rounds: 15 });
  });
});

describe('turned map engine', () => {
  it('puts items of different kinds on different cells', () => {
    const rng = seededRng(1);
    for (let n = 2; n <= 8; n++) {
      const items = makeItems(4, n, rng);
      expect(items).toHaveLength(n);
      expect(new Set(items.map((i) => i.kind)).size).toBe(n);
      expect(new Set(items.map((i) => i.cell.row * 4 + i.cell.col)).size).toBe(n);
      for (const it of items) {
        expect(KINDS).toContain(it.kind);
        expect(it.cell.row).toBeGreaterThanOrEqual(0);
        expect(it.cell.col).toBeLessThan(4);
      }
    }
  });

  it('balances 90° turns across rounds', () => {
    const angles = makeAngles('quarter', 9, seededRng(2));
    expect(angles.filter((a) => a === 90)).toHaveLength(3);
    expect(angles.filter((a) => a === 180)).toHaveLength(3);
    expect(angles.filter((a) => a === 270)).toHaveLength(3);
    const ten = makeAngles('quarter', 10, seededRng(3));
    for (const a of [90, 180, 270]) expect(ten.filter((x) => x === a).length).toBeGreaterThanOrEqual(3);
  });

  it('keeps "any angle" turns away from upright, in 5° steps', () => {
    const angles = makeAngles('any', 500, seededRng(4));
    for (const a of angles) {
      expect(a % 5).toBe(0);
      expect(a).toBeGreaterThanOrEqual(MIN_ANY_ANGLE);
      expect(a).toBeLessThanOrEqual(360 - MIN_ANY_ANGLE);
    }
    expect(Math.min(...angles)).toBe(MIN_ANY_ANGLE);
    expect(Math.max(...angles)).toBe(360 - MIN_ANY_ANGLE);
  });

  it('creates one round per setting with every item asked once', () => {
    const s = createGame(settings, seededRng(5));
    expect(s.rounds).toHaveLength(6);
    for (const r of s.rounds) {
      expect(r.items).toHaveLength(4);
      expect([...r.order].sort()).toEqual([0, 1, 2, 3]);
    }
  });

  it('gives longer study time for more items', () => {
    expect(studyMs(2)).toBe(3600);
    expect(studyMs(8)).toBe(8400);
  });

  it('asks for items in order and ignores used or off-map cells', () => {
    let s = createGame(settings, seededRng(6));
    const round = currentRound(s)!;
    expect(currentItem(s)).toBe(round.items[round.order[0]]);
    s = place(s, { row: 0, col: 0 }).state;
    expect(s.answers).toHaveLength(1);
    expect(place(s, { row: 0, col: 0 }).state).toBe(s);
    expect(place(s, { row: 5, col: 0 }).state).toBe(s);
    expect(place(s, { row: -1, col: 2 }).state).toBe(s);
    expect(currentItem(s)).toBe(round.items[round.order[1]]);
  });

  it('scores a round when the last item is placed', () => {
    const s = createGame(settings, seededRng(7));
    const r = playRound(s, 1);
    expect(r.record).toBeDefined();
    expect(r.record!.correct).toBe(3);
    expect(r.record!.perfect).toBe(false);
    const miss = r.record!.placements.find((p) => !p.correct)!;
    expect(miss.missCells).toBeCloseTo(cellDistance(miss.cell, miss.answer));
    expect(r.done).toBe(false);
    expect(currentItem(r.state)).toBeUndefined();
    expect(place(r.state, { row: 4, col: 4 }).state).toBe(r.state);
  });

  it('moves to the next round and finishes after the last', () => {
    let s = createGame(normalizeSettings({ items: 2, grid: 4, rounds: 6 }), seededRng(8));
    expect(nextRound(s)).toBe(s); // nothing played yet
    for (let i = 0; i < 6; i++) {
      const r = playRound(s, i === 0 ? 2 : 0);
      expect(r.done).toBe(i === 5);
      s = nextRound(r.state);
    }
    const sum = summarize(s);
    expect(sum).toMatchObject({ rounds: 6, items: 12, correct: 10, perfectRounds: 5, accuracy: 83 });
    expect(sum.avgMissCells).toBeGreaterThan(0);
  });

  it('rerolls the layout of the current round but keeps its turn', () => {
    const s = createGame(settings, seededRng(9));
    const placed = place(s, { row: 1, col: 1 }).state;
    const r = rerollRound(placed, seededRng(10));
    expect(r.answers).toEqual([]);
    expect(r.rounds[0].angle).toBe(s.rounds[0].angle);
    expect(r.rounds[0]).not.toEqual(s.rounds[0]);
    expect(r.rounds[1]).toBe(s.rounds[1]);
  });

  it('summarizes an empty game', () => {
    expect(summarize(createGame(settings))).toEqual({ rounds: 0, items: 0, correct: 0, accuracy: 0, perfectRounds: 0, avgMissCells: 0 });
  });
});
