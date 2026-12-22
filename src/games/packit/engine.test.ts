import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { mirror, normalize, sameUpToRotation } from '../rotation/engine';
import { answer, CHOICES, createGame, fits, isConnected, isDone, makePuzzle, MAX_SPEED_BONUS, nearMiss, rotate, speedBonus, summarize, WRONG_PENALTY, type Cell } from './engine';
import { describeSettings, normalizeSettings } from './settings';

const L: Cell[] = [[0, 0], [0, 1], [0, 2], [1, 2]];

describe('settings', () => {
  it('normalizes bad input to defaults', () => {
    expect(normalizeSettings({ size: 9, flips: 'yes', rounds: 3, puzzleSec: 1 })).toEqual({ size: 4, flips: false, rounds: 15, puzzleSec: 12 });
    expect(normalizeSettings({ size: 6, flips: true, rounds: 20, puzzleSec: 8 })).toEqual({ size: 6, flips: true, rounds: 20, puzzleSec: 8 });
    expect(describeSettings(normalizeSettings({ flips: true }))).toBe('4-square pieces · flips · 15 rounds · 12 s each');
  });
});

describe('shape helpers', () => {
  it('rotates and checks fits with and without flips', () => {
    expect(sameUpToRotation(rotate(L, 1), L)).toBe(true);
    expect(rotate(L, 4)).toEqual(normalize(L));
    const J = normalize(mirror(L));
    expect(fits(L, J, false)).toBe(false);
    expect(fits(L, J, true)).toBe(true);
    expect(fits(L, rotate(L, 3), false)).toBe(true);
    expect(fits(L, [[0, 0], [1, 0], [2, 0]], true)).toBe(false);
  });
  it('makes connected near misses of the same size that do not fit', () => {
    const rng = seededRng(2);
    for (let i = 0; i < 30; i++) {
      const m = nearMiss(L, rng);
      if (!m) continue;
      expect(m).toHaveLength(4);
      expect(isConnected(m)).toBe(true);
    }
    expect(isConnected([[0, 0], [2, 0]])).toBe(false);
  });
});

describe('makePuzzle', () => {
  it('has exactly one piece that fills the gap, and a full suitcase around it', () => {
    for (const size of [3, 4, 5, 6]) {
      for (const flips of [false, true]) {
        for (let seed = 0; seed < 25; seed++) {
          const p = makePuzzle(size, flips, seededRng(seed * 7 + size));
          expect(p.gap).toHaveLength(size);
          expect(isConnected(p.gap)).toBe(true);
          expect(p.choices).toHaveLength(CHOICES);
          const fitting = p.choices.map((c) => fits(normalize(p.gap), c, flips));
          expect(fitting.filter(Boolean)).toHaveLength(1);
          expect(fitting[p.answer]).toBe(true);
          // Every square is either in the gap or in exactly one packed item.
          const seen = new Map<string, number>();
          for (const c of [...p.gap, ...p.items.flatMap((it) => it.cells)]) {
            expect(c[0]).toBeGreaterThanOrEqual(0);
            expect(c[1]).toBeGreaterThanOrEqual(0);
            expect(c[0]).toBeLessThan(p.cols);
            expect(c[1]).toBeLessThan(p.rows);
            seen.set(`${c[0]},${c[1]}`, (seen.get(`${c[0]},${c[1]}`) ?? 0) + 1);
          }
          expect(seen.size).toBe(p.cols * p.rows);
          expect([...seen.values()].every((v) => v === 1)).toBe(true);
          for (const it of p.items) {
            expect(it.cells.length).toBeLessThanOrEqual(4);
            expect(isConnected(it.cells)).toBe(true);
          }
          if (!flips) expect(p.flipped).toBe(false);
        }
      }
    }
  });
  it('uses the mirror image as a trap when flips are off', () => {
    let traps = 0;
    for (let seed = 0; seed < 40; seed++) {
      const p = makePuzzle(5, false, seededRng(seed));
      const gap = normalize(p.gap);
      if (p.choices.some((c, i) => i !== p.answer && sameUpToRotation(normalize(mirror(gap)), c) && !sameUpToRotation(gap, c))) traps++;
    }
    expect(traps).toBeGreaterThan(20);
  });
  it('sometimes shows the right piece flipped when flips are on', () => {
    const flipped = Array.from({ length: 40 }, (_, seed) => makePuzzle(5, true, seededRng(seed)).flipped).filter(Boolean).length;
    expect(flipped).toBeGreaterThan(5);
  });
});

describe('answer', () => {
  it('scores fits with a speed bonus, penalizes wrong picks and ends after the rounds', () => {
    let s = createGame(normalizeSettings({ rounds: 10, puzzleSec: 20 }), seededRng(5));
    expect(speedBonus(0, 20000)).toBe(MAX_SPEED_BONUS);
    expect(speedBonus(10000, 20000)).toBe(25);
    expect(speedBonus(30000, 20000)).toBe(0);
    const r1 = answer(s, s.puzzles[0].answer, 5000)!;
    expect(r1.record).toMatchObject({ correct: true, speedBonus: 38, points: 88 });
    const wrongIndex = (r1.state.puzzles[1].answer + 1) % CHOICES;
    const r2 = answer(r1.state, wrongIndex, 3000)!;
    expect(r2.record).toMatchObject({ correct: false, points: -WRONG_PENALTY, speedBonus: 0 });
    const r3 = answer(r2.state, null, 20000)!;
    expect(r3.record.points).toBe(0);
    s = r3.state;
    while (!isDone(s)) s = answer(s, s.puzzles[s.records.length].answer, 8000)!.state;
    expect(answer(s, 0, 1)).toBeNull();
    expect(summarize(s)).toMatchObject({ answered: 10, correct: 8, wrong: 1, timeouts: 1, accuracy: 80, speedBonus: 38 + 7 * 30, medianRtMs: 8000 });
  });
});
