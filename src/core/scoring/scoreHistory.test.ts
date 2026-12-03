import { describe, expect, it } from 'vitest';
import { addScore, byDay, capPerGame, getScoreHistory, groupBySettings, removeScores, stableKey, type ScoreEntry } from './scoreHistory';

const e = (id: string, gameId: string, at: number, score: number, settings: unknown = {}): ScoreEntry => ({
  id, gameId, at, score, durationMs: 1000, settings,
});

describe('stableKey', () => {
  it('ignores key order', () => {
    expect(stableKey({ size: 5, content: 'numbers' })).toBe(stableKey({ content: 'numbers', size: 5 }));
    expect(stableKey({ a: [1, { c: 2, b: 1 }] })).toBe(stableKey({ a: [1, { b: 1, c: 2 }] }));
  });
  it('tells different settings apart', () => {
    expect(stableKey({ size: 5 })).not.toBe(stableKey({ size: 6 }));
  });
});

describe('groupBySettings', () => {
  it('groups one game by normalized settings, oldest first', () => {
    const normalize = (raw: unknown) => ({ size: (raw as { size?: number })?.size ?? 5 });
    const list = [e('1', 'g', 30, 10, { size: 5 }), e('2', 'g', 10, 20, {}), e('3', 'g', 20, 30, { size: 6 }), e('4', 'other', 5, 99, { size: 5 })];
    const groups = groupBySettings(list, 'g', normalize);
    expect(groups.size).toBe(2);
    // {} normalizes to size 5, so it joins the size-5 group.
    expect(groups.get(stableKey({ size: 5 }))!.entries.map((x) => x.id)).toEqual(['2', '1']);
    expect(groups.get(stableKey({ size: 6 }))!.entries.map((x) => x.id)).toEqual(['3']);
  });
});

describe('capPerGame', () => {
  it("drops only the over-cap game's oldest entries", () => {
    const list = [e('a1', 'a', 1, 1), e('b1', 'b', 2, 1), e('a2', 'a', 3, 1), e('a3', 'a', 4, 1), e('b2', 'b', 5, 1)];
    expect(capPerGame(list, 2).map((x) => x.id)).toEqual(['b1', 'a2', 'a3', 'b2']);
  });
});

describe('store', () => {
  it('adds once per session and removes by id, even without storage', () => {
    addScore(e('s1', 'g', 1, 10));
    addScore(e('s1', 'g', 1, 10));
    addScore(e('s2', 'g', 2, 20));
    expect(getScoreHistory().map((x) => x.id)).toEqual(['s1', 's2']);
    removeScores(new Set(['s1']));
    expect(getScoreHistory().map((x) => x.id)).toEqual(['s2']);
  });
});

describe('byDay', () => {
  it('rolls entries up per local day with average, best and count', () => {
    const day1 = new Date(2026, 11, 1, 9).getTime();
    const day2 = new Date(2026, 11, 3, 23, 59).getTime();
    const days = byDay([e('1', 'g', day1, 100), e('2', 'g', day1 + 3600e3, 201), e('3', 'g', day2, 50)]);
    expect(days.map((d) => [d.day, d.average, d.best, d.games])).toEqual([
      ['2026-12-01', 151, 201, 2],
      ['2026-12-03', 50, 50, 1],
    ]);
  });
});
