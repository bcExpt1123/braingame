import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  answer,
  BOARD_R,
  createGame,
  currentBoard,
  distanceToLine,
  EVEN_SHARE,
  isDone,
  LINE_CLEARANCE,
  lineEnds,
  makeBoard,
  MAX_SPEED_BONUS,
  MIN_SPACING,
  SHARE,
  sideOf,
  speedBonus,
  splitCounts,
  summarize,
} from './engine';
import { CLOSENESS, describeSettings, DOT_RANGES, normalizeSettings } from './settings';

describe('settings', () => {
  it('fills defaults and rejects unknown values', () => {
    expect(normalizeSettings(undefined)).toEqual({ dots: 'some', closeness: 'normal', rounds: 20, itemSec: 5 });
    expect(normalizeSettings({ dots: 'lots', closeness: 'brutal', rounds: 7, itemSec: 4 })).toEqual({ dots: 'some', closeness: 'normal', rounds: 20, itemSec: 5 });
    expect(normalizeSettings({ dots: 'many', closeness: 'hard', rounds: '30', itemSec: 3 })).toEqual({ dots: 'many', closeness: 'hard', rounds: 30, itemSec: 3 });
    expect(describeSettings(normalizeSettings({}))).toBe('20–40 dots · normal · 20 boards · 5 s');
  });
});

describe('geometry', () => {
  it('tells the sides of an upright and a tilted line', () => {
    const up = { cx: 50, cy: 50, tiltDeg: 0 };
    expect(sideOf(up, 30, 50)).toBe('left');
    expect(sideOf(up, 70, 10)).toBe('right');
    expect(distanceToLine(up, 40, 90)).toBeCloseTo(10, 6);
    // Top leaning right by 45°: a point straight above the center is now on the left.
    const lean = { cx: 50, cy: 50, tiltDeg: 45 };
    expect(sideOf(lean, 50, 20)).toBe('left');
    expect(sideOf(lean, 50, 80)).toBe('right');
  });
  it('ends the line on the rim', () => {
    for (const line of [{ cx: 50, cy: 50, tiltDeg: 0 }, { cx: 60, cy: 50, tiltDeg: -30 }]) {
      const [x1, y1, x2, y2] = lineEnds(line);
      expect(Math.hypot(x1 - 50, y1 - 50)).toBeCloseTo(BOARD_R, 6);
      expect(Math.hypot(x2 - 50, y2 - 50)).toBeCloseTo(BOARD_R, 6);
      expect(distanceToLine(line, x1, y1)).toBeCloseTo(0, 6);
    }
  });
});

describe('splitCounts', () => {
  it('gives the bigger side its share, always at least one more, either side', () => {
    const rng = seededRng(3);
    for (const c of CLOSENESS) {
      let left = 0;
      for (let i = 0; i < 400; i++) {
        const total = 10 + (i % 61);
        const [l, r] = splitCounts(total, c.id, false, rng);
        expect(l + r).toBe(total);
        expect(l).not.toBe(r);
        const big = Math.max(l, r);
        const [lo, hi] = SHARE[c.id];
        // Rounding may push the share a little past the range on small boards.
        expect(big / total).toBeGreaterThanOrEqual(Math.min(lo - 0.5 / total, 0.5 + 1 / total) - 1e-9);
        expect(big / total).toBeLessThanOrEqual(hi + 0.5 / total + 1e-9);
        if (l > r) left++;
      }
      expect(left).toBeGreaterThan(160);
      expect(left).toBeLessThan(240);
    }
    expect(splitCounts(31, 'hard', true, rng)).toEqual([16, 16]);
  });
});

describe('makeBoard', () => {
  it('puts the right number of dots on each side, apart from each other and the line, inside the board', () => {
    const rng = seededRng(5);
    for (const range of DOT_RANGES) {
      for (const c of CLOSENESS) {
        for (let i = 0; i < 6; i++) {
          const b = makeBoard(range.max, c.id, i === 0, rng);
          expect(b.dots.length).toBe(b.left + b.right);
          expect(b.dots.filter((d) => d.side === 'left').length).toBe(b.left);
          expect(b.answer).toBe(b.left > b.right ? 'left' : b.left < b.right ? 'right' : 'even');
          for (const d of b.dots) {
            expect(sideOf(b.line, d.x, d.y)).toBe(d.side);
            expect(distanceToLine(b.line, d.x, d.y)).toBeGreaterThanOrEqual(LINE_CLEARANCE - 0.02);
            expect(Math.hypot(d.x - 50, d.y - 50)).toBeLessThan(BOARD_R);
          }
          for (let a = 0; a < b.dots.length; a++)
            for (let z = a + 1; z < b.dots.length; z++) expect(Math.hypot(b.dots[a].x - b.dots[z].x, b.dots[a].y - b.dots[z].y)).toBeGreaterThanOrEqual(MIN_SPACING - 0.03);
        }
      }
    }
  });
});

describe('game', () => {
  it('deals the set number of boards with the even share, in range', () => {
    const s = createGame(normalizeSettings({ rounds: 20, dots: 'few' }), seededRng(9));
    expect(s.boards.length).toBe(20);
    expect(s.boards.filter((b) => b.answer === 'even').length).toBe(Math.round(20 * EVEN_SHARE));
    for (const b of s.boards) {
      expect(b.dots.length).toBeGreaterThanOrEqual(10);
      expect(b.dots.length).toBeLessThanOrEqual(21); // an even split of an odd count rounds up
    }
  });
  it('scores answers with a speed bonus and counts timeouts', () => {
    let s = createGame(normalizeSettings({ rounds: 10, itemSec: 5 }), seededRng(2));
    const first = currentBoard(s)!;
    let r = answer(s, first.answer, 1250)!;
    expect(r.record).toMatchObject({ correct: true, rtMs: 1250, speedBonus: 38 });
    s = r.state;
    const wrong = currentBoard(s)!.answer === 'left' ? 'right' : 'left';
    r = answer(s, wrong, 900)!;
    expect(r.record).toMatchObject({ correct: false, speedBonus: 0 });
    r = answer(r.state, null, 5000)!;
    expect(r.record.given).toBeNull();
    s = r.state;
    while (!isDone(s)) s = answer(s, currentBoard(s)!.answer, 2500)!.state;
    expect(answer(s, 'left', 100)).toBeNull();
    const sum = summarize(s);
    expect(sum).toMatchObject({ answered: 10, correct: 8, wrong: 1, timeouts: 1, accuracy: 80, speedBonus: 38 + 7 * 25, medianRtMs: 2500 });
    expect(sum.evenTotal).toBe(2);
  });
  it('gives the speed bonus from full at once to 0 at the limit', () => {
    expect(speedBonus(0, 5000)).toBe(MAX_SPEED_BONUS);
    expect(speedBonus(2500, 5000)).toBe(25);
    expect(speedBonus(6000, 5000)).toBe(0);
  });
});
