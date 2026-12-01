import { describe, expect, it } from 'vitest';
import { applyTap, createGame, flipped, hint, litCount, reset, solve, tap } from './engine';
import { describeSettings, normalizeSettings, type FlipPattern } from './settings';

/** Deterministic RNG (mulberry32) so boards are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const applyAll = (lights: boolean[], size: number, pattern: FlipPattern, taps: number[]) =>
  taps.reduce((l, i) => applyTap(l, size, pattern, i), lights);

/** Fewest taps by trying every subset (only for tiny boards). */
function bruteForceMin(lights: boolean[], size: number, pattern: FlipPattern): number | null {
  const n = size * size;
  let best: number | null = null;
  for (let mask = 0; mask < 1 << n; mask++) {
    const taps = Array.from({ length: n }, (_, i) => i).filter((i) => mask & (1 << i));
    if (best != null && taps.length >= best) continue;
    if (litCount(applyAll(lights, size, pattern, taps)) === 0) best = taps.length;
  }
  return best;
}

describe('flipped', () => {
  it('flips the plus or the 3×3 square around a tile, clipped at the edges', () => {
    expect(flipped(3, 'plus', 4).sort()).toEqual([1, 3, 4, 5, 7]);
    expect(flipped(3, 'plus', 0).sort()).toEqual([0, 1, 3]);
    expect(flipped(3, 'square', 4)).toHaveLength(9);
    expect(flipped(3, 'square', 0).sort()).toEqual([0, 1, 3, 4]);
    expect(flipped(5, 'square', 2).sort((a, b) => a - b)).toEqual([1, 2, 3, 6, 7, 8]);
  });
});

describe('solve', () => {
  it('finds a shortest solution, matching brute force on 3×3 and 4×4', () => {
    for (const pattern of ['plus', 'square'] as const) {
      for (const size of [3, 4]) {
        for (let seed = 0; seed < (size === 3 ? 40 : 6); seed++) {
          const s = createGame(normalizeSettings({ size, pattern, difficulty: 'hard' }), seeded(seed * 7 + size));
          const sol = solve(s.lights, size, pattern)!;
          expect(litCount(applyAll(s.lights, size, pattern, sol))).toBe(0);
          expect(sol.length).toBe(bruteForceMin(s.lights, size, pattern));
          expect(s.par).toBe(sol.length);
        }
      }
    }
  });
  it('returns null for a board that cannot be solved', () => {
    // On 4×4 plus, a single lit corner is not reachable (the pattern has a null space).
    const lights = Array(16).fill(false);
    lights[0] = true;
    expect(solve(lights, 4, 'plus')).toBeNull();
  });
  it('solves every dealt board up to 7×7 for both patterns', () => {
    for (const pattern of ['plus', 'square'] as const) {
      for (let size = 3; size <= 7; size++) {
        const s = createGame(normalizeSettings({ size, pattern, difficulty: 'medium' }), seeded(size * 13));
        const sol = solve(s.lights, size, pattern)!;
        expect(sol.length).toBe(s.par);
        expect(s.par).toBeGreaterThan(0);
        expect(litCount(applyAll(s.lights, size, pattern, sol))).toBe(0);
      }
    }
  });
});

describe('play', () => {
  it('counts moves, solves, and ignores taps after solving', () => {
    let s = createGame(normalizeSettings({ size: 5 }), seeded(11));
    for (const i of solve(s.lights, 5, 'plus')!) s = tap(s, i).state;
    expect(s.solved).toBe(true);
    expect(s.moves).toBe(s.par);
    expect(tap(s, 0).flipped).toEqual([]);
  });
  it('resets to the dealt board but keeps the move count', () => {
    let s = createGame(normalizeSettings({ size: 4 }), seeded(12));
    const dealt = s.lights;
    s = tap(tap(s, 0).state, 5).state;
    s = reset(s);
    expect(s.lights).toEqual(dealt);
    expect(s.moves).toBe(2);
  });
  it('gives a hint from a shortest solution of the current board', () => {
    let s = createGame(normalizeSettings({ size: 5, difficulty: 'easy' }), seeded(13));
    s = tap(s, 12).state; // a detour
    const h = hint(s);
    expect(h.state.hints).toBe(1);
    expect(h.remaining).toBe(solve(s.lights, 5, 'plus')!.length);
    const after = tap(h.state, h.index!).state;
    expect(solve(after.lights, 5, 'plus')!.length).toBe(h.remaining - 1);
  });
  it('makes harder boards need more moves on average', () => {
    const avg = (difficulty: string) => {
      let sum = 0;
      for (let seed = 0; seed < 20; seed++) sum += createGame(normalizeSettings({ size: 6, difficulty }), seeded(seed)).par;
      return sum / 20;
    };
    expect(avg('easy')).toBeLessThan(avg('hard'));
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ size: 12, pattern: 'hex', difficulty: 'nightmare' })).toEqual({ size: 7, pattern: 'plus', difficulty: 'medium' });
    expect(normalizeSettings({ size: 1 }).size).toBe(3);
    expect(describeSettings(normalizeSettings({ size: 4, pattern: 'square', difficulty: 'hard' }))).toBe('4×4 · square · hard');
  });
});
