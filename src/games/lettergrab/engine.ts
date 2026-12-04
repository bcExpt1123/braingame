import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { wordPoints } from '../anagram/rules';
import { DICTIONARY } from '../anagram/words';
import type { LetterGrabSettings } from './settings';

export { wordPoints };

/** Letters of a grid, row by row, lowercase. */
export interface Grid {
  size: number;
  letters: string[];
}

/** Cells next to cell `i`, diagonals included. */
export function neighbors(i: number, size: number): number[] {
  const r = Math.floor(i / size);
  const c = i % size;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < size && cc >= 0 && cc < size) out.push(rr * size + cc);
    }
  }
  return out;
}

export const isAdjacent = (a: number, b: number, size: number) =>
  a !== b && Math.abs(Math.floor(a / size) - Math.floor(b / size)) <= 1 && Math.abs((a % size) - (b % size)) <= 1;

/** A path is cells in order, each next to the one before, none used twice. */
export function isValidPath(path: readonly number[], size: number): boolean {
  if (path.length === 0) return false;
  const seen = new Set<number>();
  for (let k = 0; k < path.length; k++) {
    const i = path[k];
    if (!Number.isInteger(i) || i < 0 || i >= size * size || seen.has(i)) return false;
    if (k > 0 && !isAdjacent(path[k - 1], i, size)) return false;
    seen.add(i);
  }
  return true;
}

export const pathWord = (grid: Grid, path: readonly number[]) => path.map((i) => grid.letters[i]).join('');

let prefixCache: ReadonlySet<string> | null = null;
/** Every beginning of every dictionary word, so the solver can stop early. */
function prefixes(): ReadonlySet<string> {
  if (!prefixCache) {
    const s = new Set<string>();
    for (const w of DICTIONARY) for (let k = 1; k <= w.length; k++) s.add(w.slice(0, k));
    prefixCache = s;
  }
  return prefixCache;
}

/** Every dictionary word of at least `minLength` letters that can be traced in the grid, sorted longest first, then A–Z. */
export function solve(grid: Grid, minLength: number): string[] {
  const pre = prefixes();
  const found = new Set<string>();
  const used = new Array<boolean>(grid.letters.length).fill(false);
  const walk = (i: number, word: string) => {
    const w = word + grid.letters[i];
    if (!pre.has(w)) return;
    if (w.length >= minLength && DICTIONARY.has(w)) found.add(w);
    used[i] = true;
    for (const j of neighbors(i, grid.size)) if (!used[j]) walk(j, w);
    used[i] = false;
  };
  for (let i = 0; i < grid.letters.length; i++) walk(i, '');
  return sortWords([...found]);
}

export const sortWords = (words: readonly string[]) => [...words].sort((a, b) => b.length - a.length || a.localeCompare(b));

/** A path that spells `word` in the grid, or null. */
export function findPath(grid: Grid, word: string): number[] | null {
  const w = word.toLowerCase();
  if (!w) return null;
  const path: number[] = [];
  const used = new Set<number>();
  const walk = (i: number, k: number): boolean => {
    if (grid.letters[i] !== w[k]) return false;
    path.push(i);
    used.add(i);
    if (k === w.length - 1) return true;
    for (const j of neighbors(i, grid.size)) if (!used.has(j) && walk(j, k + 1)) return true;
    path.pop();
    used.delete(i);
    return false;
  };
  for (let i = 0; i < grid.letters.length; i++) if (walk(i, 0)) return path;
  return null;
}

/** English letter frequencies (per 1000), for filling the cells no planted word uses. */
const FREQ: Record<string, number> = {
  e: 120, t: 85, a: 82, o: 75, i: 72, n: 70, s: 66, r: 62, h: 45, l: 42, d: 40, c: 30, u: 29, m: 26, f: 21,
  p: 20, g: 20, w: 17, y: 17, b: 15, v: 10, k: 8, x: 2, j: 2, q: 1, z: 1,
};
const FREQ_TOTAL = Object.values(FREQ).reduce((a, b) => a + b, 0);

function randomLetter(rng: Rng): string {
  let x = rng() * FREQ_TOTAL;
  for (const [l, f] of Object.entries(FREQ)) {
    x -= f;
    if (x < 0) return l;
  }
  return 'e';
}

/** Tries to lay `word` along a random path, over empty cells or cells that already hold the right letter. */
function plant(letters: (string | null)[], size: number, word: string, rng: Rng): boolean {
  const used = new Set<number>();
  const path: number[] = [];
  const walk = (i: number, k: number): boolean => {
    const cur = letters[i];
    if (used.has(i) || (cur != null && cur !== word[k])) return false;
    used.add(i);
    path.push(i);
    if (k === word.length - 1) return true;
    for (const j of shuffle(neighbors(i, size), rng)) if (walk(j, k + 1)) return true;
    used.delete(i);
    path.pop();
    return false;
  };
  for (const start of shuffle([...letters.keys()], rng)) {
    if (walk(start, 0)) {
      path.forEach((cell, k) => (letters[cell] = word[k]));
      return true;
    }
  }
  return false;
}

/** How many words a fresh grid must hold, by size and shortest word. */
export const TARGET_WORDS: Record<number, Record<number, number>> = {
  4: { 4: 20, 5: 9 },
  5: { 4: 40, 5: 20 },
};

let wordsByLength: Map<number, string[]> | null = null;
function wordsOfLength(n: number): string[] {
  if (!wordsByLength) {
    wordsByLength = new Map();
    for (const w of DICTIONARY) {
      const list = wordsByLength.get(w.length) ?? [];
      list.push(w);
      wordsByLength.set(w.length, list);
    }
  }
  return wordsByLength.get(n) ?? [];
}

/**
 * A grid that holds plenty of words: plant a few list words along random paths, fill the rest by
 * letter frequency, solve it, and keep the best of up to `tries` grids that reaches the target.
 */
export function generateGrid(size: number, minLength: number, rng: Rng = Math.random, tries = 200): { grid: Grid; words: string[] } {
  const target = TARGET_WORDS[size]?.[minLength] ?? 10;
  let best: { grid: Grid; words: string[] } | null = null;
  for (let t = 0; t < tries; t++) {
    const letters: (string | null)[] = new Array(size * size).fill(null);
    const plantCount = size === 4 ? 3 : 5;
    for (let p = 0; p < plantCount * 3 && letters.some((l) => l == null); p++) {
      const len = minLength + randomInt(Math.min(8, size * size) - minLength + 1, rng);
      const pool = wordsOfLength(len);
      plant(letters, size, pool[randomInt(pool.length, rng)], rng);
    }
    const grid: Grid = { size, letters: letters.map((l) => l ?? randomLetter(rng)) };
    const words = solve(grid, minLength);
    if (!best || words.length > best.words.length) best = { grid, words };
    if (words.length >= target) break;
  }
  return best!;
}

export type SubmitResult = 'found' | 'repeat' | 'short' | 'unknown' | 'invalid';

export interface FoundWord {
  word: string;
  points: number;
  /** Time into the round, ms. */
  atMs: number;
}

export interface LetterGrabState {
  grid: Grid;
  minLength: number;
  /** Every word in the grid. */
  words: string[];
  found: FoundWord[];
  /** Submissions that were not new words (repeats, too short, not in the list). */
  misses: number;
}

export function createGame(settings: LetterGrabSettings, rng: Rng = Math.random): LetterGrabState {
  const { grid, words } = generateGrid(settings.size, settings.minLength, rng);
  return { grid, minLength: settings.minLength, words, found: [], misses: 0 };
}

/** Checks a traced path and, if it spells a new word, adds it. */
export function submit(state: LetterGrabState, path: readonly number[], atMs: number): { state: LetterGrabState; result: SubmitResult; word: string; points: number } {
  if (!isValidPath(path, state.grid.size)) return { state, result: 'invalid', word: '', points: 0 };
  const word = pathWord(state.grid, path);
  let result: SubmitResult;
  if (word.length < state.minLength) result = 'short';
  else if (state.found.some((f) => f.word === word)) result = 'repeat';
  else if (!DICTIONARY.has(word)) result = 'unknown';
  else result = 'found';
  if (result !== 'found') {
    // A stray one- or two-letter swipe isn't counted: it's usually a slip, not a guess.
    return { state: path.length >= 3 ? { ...state, misses: state.misses + 1 } : state, result, word, points: 0 };
  }
  const points = wordPoints(word.length);
  return { state: { ...state, found: [...state.found, { word, points, atMs: Math.max(0, Math.round(atMs)) }] }, result, word, points };
}

/** Counts a typed word that can't be traced in the grid as a miss (3+ letters; shorter is a slip). */
export function recordMiss(state: LetterGrabState, word: string): LetterGrabState {
  return word.length >= 3 ? { ...state, misses: state.misses + 1 } : state;
}

export const allFound = (state: LetterGrabState) => state.found.length >= state.words.length;

export function missedWords(state: LetterGrabState): string[] {
  const got = new Set(state.found.map((f) => f.word));
  return state.words.filter((w) => !got.has(w));
}

export interface LetterGrabSummary {
  found: number;
  total: number;
  /** Share of the grid's words found, percent. */
  coverage: number;
  points: number;
  longest: string;
  misses: number;
}

export function summarize(state: LetterGrabState): LetterGrabSummary {
  const longest = state.found.reduce((best, f) => (f.word.length > best.length ? f.word : best), '');
  return {
    found: state.found.length,
    total: state.words.length,
    coverage: state.words.length ? Math.round((state.found.length / state.words.length) * 100) : 0,
    points: state.found.reduce((s, f) => s + f.points, 0),
    longest,
    misses: state.misses,
  };
}
