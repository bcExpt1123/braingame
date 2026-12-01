import { mean, round } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import type { AnagramSettings } from './settings';
import { MAX_WORD_LENGTH, MIN_WORD_LENGTH, SOLVED_PER_STEP, wordPoints } from './rules';
import { DICTIONARY, WORDS } from './words';

/** The word to find and its letters, scrambled into tiles. */
export interface Puzzle {
  word: string;
  tiles: string[];
}

/** How one word ended: solved (possibly as another word with the same letters) or skipped. */
export interface WordResult {
  word: string;
  /** What the player made; may differ from `word` when another list word uses the same letters. */
  answer: string | null;
  solved: boolean;
  hints: number;
  wrongTries: number;
  timeMs: number;
}

export interface AnagramState {
  startLength: number;
  puzzle: Puzzle;
  /** Indices into `puzzle.tiles`, in the order they were placed. */
  entry: number[];
  /** Leading letters of the word given away by hints; they stay in place. */
  hints: number;
  wrongTries: number;
  /** Every word shown this round, so none repeats. */
  seen: string[];
  results: WordResult[];
}

const sortLetters = (w: string) => [...w].sort().join('');

/** True when `candidate` is a list word made of exactly the letters of `word`. */
export function isValidAnswer(word: string, candidate: string): boolean {
  return candidate === word || (DICTIONARY.has(candidate) && sortLetters(candidate) === sortLetters(word));
}

/** Shuffles the letters so the tiles don't already spell a word that would be accepted. */
export function scramble(word: string, rng: Rng = Math.random): string[] {
  let tiles = [...word];
  for (let tries = 0; tries < 30; tries++) {
    tiles = shuffle(tiles, rng);
    if (!isValidAnswer(word, tiles.join(''))) return tiles;
  }
  return tiles;
}

export function lengthFor(startLength: number, solved: number): number {
  return Math.min(MAX_WORD_LENGTH, Math.max(MIN_WORD_LENGTH, startLength + Math.floor(solved / SOLVED_PER_STEP)));
}

/** A word of the given length not seen yet this round (falls back to a seen one if all are used). */
export function pickWord(length: number, seen: readonly string[], rng: Rng = Math.random): string {
  const pool = WORDS[length] ?? WORDS[MIN_WORD_LENGTH];
  const used = new Set(seen);
  const fresh = pool.filter((w) => !used.has(w));
  const from = fresh.length ? fresh : pool;
  return from[randomInt(from.length, rng)];
}

function newPuzzle(length: number, seen: readonly string[], rng: Rng): Puzzle {
  const word = pickWord(length, seen, rng);
  return { word, tiles: scramble(word, rng) };
}

export function createGame(settings: AnagramSettings, rng: Rng = Math.random): AnagramState {
  const puzzle = newPuzzle(lengthFor(settings.startLength, 0), [], rng);
  return { startLength: settings.startLength, puzzle, entry: [], hints: 0, wrongTries: 0, seen: [puzzle.word], results: [] };
}

export function solvedCount(state: AnagramState): number {
  return state.results.filter((r) => r.solved).length;
}

export function currentLength(state: AnagramState): number {
  return state.puzzle.word.length;
}

/** The letters placed so far. */
export function entryText(state: AnagramState): string {
  return state.entry.map((i) => state.puzzle.tiles[i]).join('');
}

/** The most hints one word can take: all letters but the last. */
export function maxHints(state: AnagramState): number {
  return currentLength(state) - 1;
}

/** Tile indices that spell the first `count` letters of the word. */
function hintEntry(puzzle: Puzzle, count: number): number[] {
  const out: number[] = [];
  for (const ch of puzzle.word.slice(0, count)) {
    const i = puzzle.tiles.findIndex((t, idx) => t === ch && !out.includes(idx));
    out.push(i);
  }
  return out;
}

function advance(state: AnagramState, result: WordResult, rng: Rng): AnagramState {
  const results = [...state.results, result];
  const length = lengthFor(state.startLength, results.filter((r) => r.solved).length);
  const puzzle = newPuzzle(length, state.seen, rng);
  return { ...state, puzzle, entry: [], hints: 0, wrongTries: 0, seen: [...state.seen, puzzle.word], results };
}

export type PlaceOutcome = 'placed' | 'solved' | 'wrong' | 'ignored';

export interface PlaceResult {
  state: AnagramState;
  outcome: PlaceOutcome;
  /** Set when a word was solved or a full wrong word was made. */
  attempt?: string;
  result?: WordResult;
  lengthUp?: boolean;
}

/**
 * Places a tile. When every tile is placed the word is checked: a valid word moves on to the next
 * puzzle, a wrong one is counted and the entry goes back to the hinted letters.
 * `timeMs` is how long the current word has been shown.
 */
export function placeTile(state: AnagramState, index: number, timeMs: number, rng: Rng = Math.random): PlaceResult {
  const { tiles, word } = state.puzzle;
  if (index < 0 || index >= tiles.length || state.entry.includes(index)) return { state, outcome: 'ignored' };
  const entry = [...state.entry, index];
  if (entry.length < tiles.length) return { state: { ...state, entry }, outcome: 'placed' };
  const attempt = entry.map((i) => tiles[i]).join('');
  if (!isValidAnswer(word, attempt)) {
    const next = { ...state, entry: hintEntry(state.puzzle, state.hints), wrongTries: state.wrongTries + 1 };
    return { state: next, outcome: 'wrong', attempt };
  }
  const result: WordResult = {
    word,
    answer: attempt,
    solved: true,
    hints: state.hints,
    wrongTries: state.wrongTries,
    timeMs: Math.max(0, Math.round(timeMs)),
  };
  const next = advance(state, result, rng);
  return { state: next, outcome: 'solved', attempt, result, lengthUp: currentLength(next) > word.length };
}

/** Places the first free tile showing `letter` (case-insensitive). */
export function typeLetter(state: AnagramState, letter: string, timeMs: number, rng: Rng = Math.random): PlaceResult {
  const ch = letter.toLowerCase();
  const index = state.puzzle.tiles.findIndex((t, i) => t === ch && !state.entry.includes(i));
  return index < 0 ? { state, outcome: 'ignored' } : placeTile(state, index, timeMs, rng);
}

/** Removes the last placed tile, but never a hinted letter. */
export function backspace(state: AnagramState): AnagramState {
  return state.entry.length > state.hints ? { ...state, entry: state.entry.slice(0, -1) } : state;
}

/** Takes back every placed tile except the hinted letters. */
export function clearEntry(state: AnagramState): AnagramState {
  return state.entry.length > state.hints ? { ...state, entry: state.entry.slice(0, state.hints) } : state;
}

/** Reveals the next letter of the word in place; the rest of the entry is cleared. */
export function takeHint(state: AnagramState): AnagramState | null {
  if (state.hints >= maxHints(state)) return null;
  const hints = state.hints + 1;
  return { ...state, hints, entry: hintEntry(state.puzzle, hints) };
}

/** Reorders the tiles (handy when you're stuck); placed tiles stay placed. */
export function reshuffle(state: AnagramState, rng: Rng = Math.random): AnagramState {
  const order = shuffle(
    state.puzzle.tiles.map((_, i) => i),
    rng,
  );
  const tiles = order.map((i) => state.puzzle.tiles[i]);
  const entry = state.entry.map((i) => order.indexOf(i));
  return { ...state, puzzle: { ...state.puzzle, tiles }, entry };
}

/** Gives up on the current word and moves on. */
export function skip(state: AnagramState, timeMs: number, rng: Rng = Math.random): { state: AnagramState; result: WordResult } {
  const result: WordResult = {
    word: state.puzzle.word,
    answer: null,
    solved: false,
    hints: state.hints,
    wrongTries: state.wrongTries,
    timeMs: Math.max(0, Math.round(timeMs)),
  };
  return { state: advance(state, result, rng), result };
}

export interface AnagramSummary {
  solved: number;
  skipped: number;
  /** Hints taken on every word, including the one on screen when time ran out. */
  hints: number;
  wrongTries: number;
  /** Sum of {@link wordPoints} over solved words. */
  lengthPoints: number;
  longest: number;
  /** Mean time to solve a word, ms. */
  meanSolveMs: number;
  /** Solved words per minute, one decimal. */
  perMinute: number;
}

export function summarize(state: AnagramState, durationSec: number): AnagramSummary {
  const solved = state.results.filter((r) => r.solved);
  return {
    solved: solved.length,
    skipped: state.results.length - solved.length,
    hints: state.results.reduce((s, r) => s + r.hints, 0) + state.hints,
    wrongTries: state.results.reduce((s, r) => s + r.wrongTries, 0) + state.wrongTries,
    lengthPoints: solved.reduce((s, r) => s + wordPoints(r.word.length), 0),
    longest: solved.reduce((m, r) => Math.max(m, r.word.length), 0),
    meanSolveMs: solved.length ? Math.round(mean(solved.map((r) => r.timeMs))) : 0,
    perMinute: durationSec > 0 ? round((solved.length * 60) / durationSec, 1) : 0,
  };
}
