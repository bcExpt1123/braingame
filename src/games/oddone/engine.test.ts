import { describe, expect, it } from 'vitest';
import { ALL_KINDS, buildRounds, createGame, currentRound, DIFF_RANGE, diffFor, diffText, isDone, pick, summarize, tileLook, type RoundResult } from './engine';
import { describeSettings, normalizeSettings } from './settings';

/** Deterministic RNG (mulberry32) so rounds are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('difference', () => {
  it('shrinks every round from the start value to the end value', () => {
    for (const kind of ALL_KINDS) {
      const [start, end] = DIFF_RANGE[kind];
      const diffs = Array.from({ length: 15 }, (_, i) => diffFor(kind, i, 15));
      expect(diffs[0]).toBe(start);
      expect(diffs.at(-1)).toBe(end);
      for (let i = 1; i < diffs.length; i++) expect(diffs[i]).toBeLessThan(diffs[i - 1]);
    }
    expect(diffFor('angle', 0, 1)).toBe(40);
  });
});

describe('buildRounds', () => {
  it('has one round per setting, odd tiles in range, and the chosen kind', () => {
    const rounds = buildRounds(normalizeSettings({ rounds: 20, grid: 6, kind: 'size' }), seeded(1));
    expect(rounds).toHaveLength(20);
    rounds.forEach((r, i) => {
      expect(r.step).toBe(i);
      expect(r.kind).toBe('size');
      expect(r.cells).toBe(36);
      expect(r.oddIndex).toBeGreaterThanOrEqual(0);
      expect(r.oddIndex).toBeLessThan(36);
    });
  });
  it('mixes kinds in mixed mode', () => {
    const kinds = new Set(buildRounds(normalizeSettings({ rounds: 20, kind: 'mixed' }), seeded(2)).map((r) => r.kind));
    expect(kinds.size).toBeGreaterThan(1);
  });
});

describe('tileLook', () => {
  it('changes only the odd tile, and only in the round kind', () => {
    for (const kind of ALL_KINDS) {
      const [round] = buildRounds(normalizeSettings({ rounds: 10, kind }), seeded(3));
      const odd = tileLook(round, round.oddIndex);
      const other = tileLook(round, (round.oddIndex + 1) % round.cells);
      const changed = (['light', 'angle', 'scale'] as const).filter((k) => odd[k] !== other[k]);
      expect(changed).toEqual([{ color: 'light', angle: 'angle', size: 'scale' }[kind]]);
      const delta = { color: odd.light - other.light, angle: odd.angle - other.angle, size: (odd.scale - other.scale) * 100 }[kind];
      expect(Math.abs(delta)).toBeCloseTo(round.diff, 5);
    }
  });
});

describe('pick', () => {
  it('counts wrong taps, moves on when the odd tile is found, and finishes', () => {
    let s = createGame(normalizeSettings({ rounds: 10, grid: 4 }), seeded(4));
    const first = currentRound(s)!;
    const wrong = pick(s, (first.oddIndex + 1) % 16, 300);
    expect(wrong.outcome).toBe('wrong');
    expect(wrong.state.wrongTaps).toBe(1);
    const found = pick(wrong.state, first.oddIndex, 1234.4);
    expect(found.outcome).toBe('found');
    expect(found.result).toEqual({ step: 0, kind: first.kind, diff: first.diff, rtMs: 1234, wrongTaps: 1 });
    expect(found.state.wrongTaps).toBe(0);
    s = found.state;
    const outcomes: string[] = [];
    while (!isDone(s)) {
      const r = pick(s, currentRound(s)!.oddIndex, 900);
      outcomes.push(r.outcome);
      s = r.state;
    }
    expect(outcomes.at(-1)).toBe('done');
    expect(pick(s, 0, 1).outcome).toBe('ignored');
  });
  it('ignores taps outside the grid', () => {
    const s = createGame(normalizeSettings({ grid: 4 }), seeded(5));
    expect(pick(s, 16, 1).outcome).toBe('ignored');
    expect(pick(s, -1, 1).outcome).toBe('ignored');
  });
});

describe('summarize', () => {
  const r = (step: number, kind: RoundResult['kind'], diff: number, rtMs: number, wrongTaps = 0): RoundResult => ({ step, kind, diff, rtMs, wrongTaps });
  it('counts finds, first tries and wrong taps, and keeps the finest first-try difference per kind', () => {
    const s = summarize([r(0, 'color', 16, 1000), r(1, 'angle', 30, 2000), r(2, 'color', 10, 1500, 2), r(3, 'color', 8, 3000)]);
    expect(s).toEqual({ found: 4, wrongTaps: 2, firstTry: 3, medianRtMs: 1750, finest: { color: 8, angle: 30 }, stepSum: 6 });
  });
});

describe('settings and text', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ rounds: 7, grid: 9, kind: 'smell' })).toEqual({ rounds: 15, grid: 5, kind: 'mixed' });
    expect(describeSettings(normalizeSettings({ rounds: 10, grid: 4, kind: 'angle' }))).toBe('10 rounds · 4×4 · angle');
  });
  it('describes differences', () => {
    expect(diffText('angle', 12.5)).toBe('12.5°');
    expect(diffText('color', 3)).toBe('3 pts lightness');
    expect(diffText('size', 6)).toBe('6% size');
  });
});
