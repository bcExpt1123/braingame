import { describe, expect, it } from 'vitest';
import { DICTIONARY } from '../anagram/words';
import {
  allFound, createGame, findPath, recordMiss, generateGrid, isAdjacent, isValidPath, missedWords, neighbors, pathWord, solve, submit, summarize, TARGET_WORDS, type Grid, type LetterGrabState,
} from './engine';
import { describeSettings, normalizeSettings } from './settings';

/** Deterministic RNG (mulberry32) so runs are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const grid = (rows: string[]): Grid => ({ size: rows.length, letters: rows.join('').split('') });

// c a k e
// o r d s
// l i n e
// d x y z
const G = grid(['cake', 'ords', 'line', 'dxyz']);

describe('grid geometry', () => {
  it('finds the 8 neighbors, fewer at the edges', () => {
    expect(neighbors(0, 4).sort((a, b) => a - b)).toEqual([1, 4, 5]);
    expect(neighbors(5, 4)).toHaveLength(8);
    expect(isAdjacent(0, 5, 4)).toBe(true);
    expect(isAdjacent(3, 4, 4)).toBe(false); // end of row 0 to start of row 1
    expect(isAdjacent(2, 2, 4)).toBe(false);
  });
  it('accepts only paths of neighbors with no cell used twice', () => {
    expect(isValidPath([0, 1, 2, 3], 4)).toBe(true);
    expect(isValidPath([0, 5, 10], 4)).toBe(true);
    expect(isValidPath([0, 2], 4)).toBe(false);
    expect(isValidPath([0, 1, 0], 4)).toBe(false);
    expect(isValidPath([], 4)).toBe(false);
    expect(isValidPath([15, 16], 4)).toBe(false);
  });
});

describe('solve and findPath', () => {
  it('finds list words traced through neighbors, longest first', () => {
    const words = solve(G, 4);
    expect(words).toContain('cake');
    expect(words).toContain('cold'); // c(0) o(4) l(8) d(12)
    expect(words).toContain('line');
    for (const w of words) {
      expect(DICTIONARY.has(w)).toBe(true);
      const p = findPath(G, w)!;
      expect(isValidPath(p, 4)).toBe(true);
      expect(pathWord(G, p)).toBe(w);
    }
    expect(words.map((w) => w.length)).toEqual([...words.map((w) => w.length)].sort((a, b) => b - a));
    expect(solve(G, 5).every((w) => w.length >= 5)).toBe(true);
  });
  it('does not reuse a cell', () => {
    const g = grid(['nonx', 'xxxx', 'xxxx', 'xxxx']);
    expect(findPath(g, 'noon')).toBeNull();
    expect(findPath(G, 'cake')).toEqual([0, 1, 2, 3]);
  });
});

describe('generateGrid', () => {
  it('always reaches the word target for every size and shortest word', () => {
    for (const size of [4, 5]) {
      for (const min of [4, 5]) {
        for (let seed = 0; seed < 15; seed++) {
          const { grid: g, words } = generateGrid(size, min, seeded(seed * 31 + size + min));
          expect(g.letters).toHaveLength(size * size);
          expect(g.letters.every((l) => /^[a-z]$/.test(l))).toBe(true);
          expect(words.length).toBeGreaterThanOrEqual(TARGET_WORDS[size][min]);
          expect(words).toEqual(solve(g, min));
        }
      }
    }
  });
});

describe('submit', () => {
  const state = (): LetterGrabState => ({ grid: G, minLength: 4, words: solve(G, 4), found: [], misses: 0 });
  it('scores a new word by length and refuses repeats, short and unknown words', () => {
    const a = submit(state(), [0, 1, 2, 3], 1200.4);
    expect(a).toMatchObject({ result: 'found', word: 'cake', points: 40 });
    expect(a.state.found).toEqual([{ word: 'cake', points: 40, atMs: 1200 }]);
    const again = submit(a.state, [0, 1, 2, 3], 2000);
    expect(again.result).toBe('repeat');
    expect(again.state.misses).toBe(1);
    expect(submit(a.state, [0, 1, 2], 2000)).toMatchObject({ result: 'short' });
    expect(submit(a.state, [12, 13, 14, 15], 2000)).toMatchObject({ result: 'unknown', word: 'dxyz' });
    expect(submit(a.state, [0, 2], 2000)).toMatchObject({ result: 'invalid', state: a.state });
    // A one- or two-letter slip is not counted as a miss.
    expect(submit(a.state, [0, 1], 2000).state.misses).toBe(0);
  });
  it('counts typed words that are not in the grid as misses, except one- and two-letter slips', () => {
    expect(recordMiss(state(), 'zzz').misses).toBe(1);
    expect(recordMiss(state(), 'zz').misses).toBe(0);
  });
  it('knows when every word is found, and lists the missed ones', () => {
    let s = state();
    for (const w of s.words.slice(0, -1)) s = submit(s, findPath(G, w)!, 0).state;
    expect(allFound(s)).toBe(false);
    expect(missedWords(s)).toEqual([s.words[s.words.length - 1]]);
    s = submit(s, findPath(G, s.words[s.words.length - 1])!, 0).state;
    expect(allFound(s)).toBe(true);
    expect(summarize(s)).toMatchObject({ found: s.words.length, total: s.words.length, coverage: 100 });
  });
  it('summarizes points, coverage and the longest word', () => {
    let s = { ...state(), words: ['cake', 'cold', 'line', 'cards'] };
    s = submit(s, findPath(G, 'cake')!, 0).state;
    s = submit(s, findPath(G, 'line')!, 0).state;
    expect(summarize(s)).toEqual({ found: 2, total: 4, coverage: 50, points: 80, longest: 'cake', misses: 0 });
  });
});

describe('createGame and settings', () => {
  it('deals a grid of the chosen size', () => {
    const s = createGame(normalizeSettings({ size: 5, minLength: 5 }), seeded(2));
    expect(s.grid.size).toBe(5);
    expect(s.minLength).toBe(5);
    expect(s.words.length).toBeGreaterThanOrEqual(TARGET_WORDS[5][5]);
  });
  it('normalizes bad input', () => {
    expect(normalizeSettings({ size: 6, durationSec: 30, minLength: 3 })).toEqual({ size: 4, durationSec: 120, minLength: 4 });
    expect(normalizeSettings({ size: '5', durationSec: '60', minLength: '5' })).toEqual({ size: 5, durationSec: 60, minLength: 5 });
    expect(describeSettings(normalizeSettings(null))).toBe('4×4 · 120 s · 4+ letters');
  });
});
