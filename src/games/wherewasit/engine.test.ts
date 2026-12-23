import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  cellAt,
  cellCenter,
  clampPoint,
  COLS,
  countMultiplier,
  dealRound,
  distance,
  EDGE,
  FAR,
  FIELD_H,
  FIELD_W,
  freeSpots,
  isRight,
  judgeRound,
  MIN_GAP,
  NEAR,
  nextCount,
  objectPoints,
  ROWS,
  summarize,
  trayOrder,
} from './engine';
import { OBJECTS } from './Objects';
import { DEFAULT_SETTINGS, MAX_OBJECTS, normalizeSettings, studyMs } from './settings';

describe('board', () => {
  it('maps cells to centers and back', () => {
    for (let i = 0; i < COLS * ROWS; i++) expect(cellAt(cellCenter(i))).toBe(i);
    expect(cellAt({ x: -5, y: 999 })).toBe((ROWS - 1) * COLS);
    expect(clampPoint({ x: -5, y: 999 })).toEqual({ x: EDGE, y: FIELD_H - EDGE });
  });

  it('spreads free spots inside the field and apart', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const pts = freeSpots(MAX_OBJECTS, seededRng(seed));
      expect(pts).toHaveLength(MAX_OBJECTS);
      for (const p of pts) {
        expect(p.x).toBeGreaterThanOrEqual(EDGE - 1e-9);
        expect(p.x).toBeLessThanOrEqual(FIELD_W - EDGE + 1e-9);
        expect(p.y).toBeGreaterThanOrEqual(EDGE - 1e-9);
        expect(p.y).toBeLessThanOrEqual(FIELD_H - EDGE + 1e-9);
      }
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) expect(distance(pts[i], pts[j])).toBeGreaterThanOrEqual(MIN_GAP - 1e-9);
    }
  });

  it('deals different objects in different spots, in both layouts', () => {
    for (const layout of ['grid', 'free'] as const)
      for (let seed = 1; seed <= 10; seed++) {
        const round = dealRound(8, layout, seededRng(seed));
        expect(round).toHaveLength(8);
        expect(new Set(round.map((p) => p.id)).size).toBe(8);
        for (const p of round) expect(OBJECTS).toContain(p.id);
        if (layout === 'grid') expect(new Set(round.map((p) => p.cell)).size).toBe(8);
        const tray = trayOrder(round, seededRng(seed));
        expect([...tray].sort()).toEqual(round.map((p) => p.id).sort());
      }
  });
});

describe('judging', () => {
  it('scores grid objects all or nothing', () => {
    const t = { id: 'key' as const, cell: 7, at: cellCenter(7) };
    expect(objectPoints('grid', t, cellCenter(7), 7)).toBe(10);
    expect(objectPoints('grid', t, cellCenter(8), 8)).toBe(0);
  });

  it('scores free objects by how close they are', () => {
    const t = { id: 'key' as const, cell: 0, at: { x: 50, y: 35 } };
    expect(objectPoints('free', t, { x: 50 + NEAR, y: 35 }, 0)).toBe(10);
    expect(objectPoints('free', t, { x: 50 + FAR, y: 35 }, 0)).toBe(0);
    const mid = objectPoints('free', t, { x: 50 + (NEAR + FAR) / 2, y: 35 }, 0);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(10);
    expect(isRight('free', 7)).toBe(true);
    expect(isRight('free', 6)).toBe(false);
    expect(isRight('grid', 10)).toBe(true);
  });

  it('judges a round with the count multiplier', () => {
    const truth = dealRound(4, 'grid', seededRng(2));
    const guesses = Object.fromEntries(truth.map((t, i) => [t.id, i < 3 ? { cell: t.cell, at: t.at } : { cell: (t.cell + 1) % 20, at: cellCenter((t.cell + 1) % 20) }]));
    const res = judgeRound('grid', truth, guesses);
    expect(res.right).toBe(3);
    expect(res.points).toBe(Math.round(30 * countMultiplier(4)));
    expect(res.objects.find((o) => !o.right)!.id).toBe(truth[3].id);
  });

  it('scales by count from 0.85 to 1.3', () => {
    expect(countMultiplier(3)).toBe(0.85);
    expect(countMultiplier(12)).toBe(1.3);
  });
});

describe('adaptive count and summary', () => {
  it('adds an object after a perfect round and drops one after two misses', () => {
    expect(nextCount(5, 5)).toBe(6);
    expect(nextCount(5, 4)).toBe(5);
    expect(nextCount(5, 3)).toBe(4);
    expect(nextCount(12, 12)).toBe(12);
    expect(nextCount(3, 0)).toBe(3);
  });

  it('sums rounds and finds the biggest perfect round', () => {
    const s = summarize([
      { count: 5, right: 5, points: 50, objects: [] },
      { count: 6, right: 4, points: 38, objects: [] },
    ]);
    expect(s).toEqual({ rounds: 2, right: 9, placed: 11, points: 88, bestPerfect: 5 });
  });
});

describe('settings', () => {
  it('gives at least 2 s to look', () => {
    expect(studyMs(3, 0.6)).toBe(2000);
    expect(studyMs(10, 1.5)).toBe(15000);
  });

  it('falls back to defaults for unknown values', () => {
    expect(normalizeSettings({ objects: 7, layout: 'x', studyPerObject: 9, rounds: 2, adaptive: 'no' })).toEqual(DEFAULT_SETTINGS);
  });
});
