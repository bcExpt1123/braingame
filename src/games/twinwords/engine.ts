import { median, round } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import { WORDS } from '../anagram/words';
import type { TwinWordsSettings } from './settings';

/** Rows on screen at once. */
export const PAGE_SIZE = 8;
/** Never more than this many "same" (or "different") rows in a row. */
export const MAX_RUN = 4;

export type Change = 'swap' | 'replace' | 'drop';
const CHANGES: readonly Change[] = ['swap', 'replace', 'drop'];

/** Look-alikes used when a character is replaced. */
const LOOKALIKES: Record<string, string> = {
  a: 'eo', b: 'dh', c: 'eo', d: 'bc', e: 'ac', f: 't', g: 'qy', h: 'nb', i: 'lj', j: 'i', k: 'h', l: 'it', m: 'nw',
  n: 'mr', o: 'ce', p: 'qg', q: 'pg', r: 'n', s: 'z', t: 'fl', u: 'vn', v: 'uy', w: 'vm', x: 'k', y: 'vg', z: 's',
  0: '68', 1: '74', 2: '75', 3: '85', 4: '19', 5: '63', 6: '85', 7: '12', 8: '36', 9: '46',
};

/** Changing a letter can spell something rude ("shift" → "shit"); such results are thrown away. */
const RUDE = /shit|fuc|fuk|cunt|cock|dick|tit|piss|crap|slut|whor|nig|fag|rape|porn|anal|anus|arse|ass$|^ass|cum|sex|twat|wank|homo|spic|nazi|poo/;

export interface Row {
  left: string;
  right: string;
  same: boolean;
  /** How the two sides differ; null when they are the same. */
  change: Change | null;
}

export interface Answer {
  said: boolean;
  correct: boolean;
  rtMs: number;
}

export interface TwinWordsState {
  /** Rows in order, always a whole number of pages. rows[answers.length] is the one to answer. */
  rows: Row[];
  answers: Answer[];
}

/** `text` with one change made to it. The result is always different from `text`. */
export function alter(text: string, change: Change, rng: Rng = Math.random): string {
  if (change === 'swap') {
    // Only neighbours that differ: swapping "ll" would change nothing.
    const spots = [...text].flatMap((c, i) => (i + 1 < text.length && c !== text[i + 1] ? [i] : []));
    if (spots.length > 0) {
      const i = spots[randomInt(spots.length, rng)];
      return text.slice(0, i) + text[i + 1] + text[i] + text.slice(i + 2);
    }
    change = 'replace';
  }
  const i = randomInt(text.length, rng);
  if (change === 'drop') return text.slice(0, i) + text.slice(i + 1);
  const options = LOOKALIKES[text[i]];
  return text.slice(0, i) + options[randomInt(options.length, rng)] + text.slice(i + 1);
}

function baseItem(settings: TwinWordsSettings, rng: Rng): string {
  const numbers = settings.content === 'numbers' || (settings.content === 'mixed' && rng() < 0.5);
  if (!numbers) {
    const words = WORDS[settings.length];
    return words[randomInt(words.length, rng)];
  }
  let out = String(1 + randomInt(9, rng));
  while (out.length < settings.length) out += randomInt(10, rng);
  return out;
}

/**
 * A row that is the same or different on both sides. A changed word is mostly not a real word, so
 * a different row has one odd-looking side, left or right at random. Half of the same rows show the
 * odd spelling on both sides, so reading one column alone says nothing about the answer.
 */
export function makeRow(settings: TwinWordsSettings, same: boolean, rng: Rng = Math.random): Row {
  for (;;) {
    const base = baseItem(settings, rng);
    const change = CHANGES[randomInt(CHANGES.length, rng)];
    const altered = alter(base, change, rng);
    if (RUDE.test(altered)) continue;
    const flip = rng() < 0.5;
    if (same) {
      const text = flip ? altered : base;
      return { left: text, right: text, same, change: null };
    }
    return { left: flip ? altered : base, right: flip ? base : altered, same, change };
  }
}

/** One more page of rows. About half are the same, with runs capped at {@link MAX_RUN}. */
export function addPage(rows: readonly Row[], settings: TwinWordsSettings, rng: Rng = Math.random): Row[] {
  const out = rows.slice();
  for (let k = 0; k < PAGE_SIZE; k++) {
    let same = rng() < 0.5;
    const tail = out.slice(-MAX_RUN);
    if (tail.length === MAX_RUN && tail.every((r) => r.same === same)) same = !same;
    let row = makeRow(settings, same, rng);
    // The page never shows the same item twice.
    while (out.slice(-PAGE_SIZE).some((r) => r.left === row.left || r.right === row.right)) row = makeRow(settings, same, rng);
    out.push(row);
  }
  return out;
}

export function createGame(settings: TwinWordsSettings, rng: Rng = Math.random): TwinWordsState {
  return { rows: addPage([], settings, rng), answers: [] };
}

/** Answers the current row and deals a new page when this one is done. */
export function answer(
  state: TwinWordsState,
  settings: TwinWordsSettings,
  saidSame: boolean,
  rtMs: number,
  rng: Rng = Math.random,
): { state: TwinWordsState; row: Row; answer: Answer } {
  const row = state.rows[state.answers.length];
  const a: Answer = { said: saidSame, correct: saidSame === row.same, rtMs: Math.max(0, Math.round(rtMs)) };
  const answers = [...state.answers, a];
  const rows = answers.length === state.rows.length ? addPage(state.rows, settings, rng) : state.rows;
  return { state: { rows, answers }, row, answer: a };
}

/** Where the two sides first differ (-1 when they are the same). */
export function firstDifference(row: Row): number {
  if (row.left === row.right) return -1;
  let i = 0;
  while (row.left[i] === row.right[i]) i++;
  return i;
}

export interface TwinWordsSummary {
  answered: number;
  correct: number;
  wrong: number;
  accuracy: number;
  /** Right rows per minute, one decimal. */
  perMinute: number;
  /** Median time of right rows, ms (0 if none). */
  medianRtMs: number;
  bestStreak: number;
  /** Different rows marked as the same. */
  missed: number;
  /** Same rows marked as different. */
  falseAlarms: number;
}

export function summarize(state: TwinWordsState, durationSec: number): TwinWordsSummary {
  const { answers } = state;
  const right = answers.filter((a) => a.correct);
  let bestStreak = 0;
  let run = 0;
  for (const a of answers) {
    run = a.correct ? run + 1 : 0;
    bestStreak = Math.max(bestStreak, run);
  }
  return {
    answered: answers.length,
    correct: right.length,
    wrong: answers.length - right.length,
    accuracy: answers.length ? round((right.length / answers.length) * 100) : 0,
    perMinute: durationSec > 0 ? round((right.length * 60) / durationSec, 1) : 0,
    medianRtMs: Math.round(median(right.map((a) => a.rtMs))),
    bestStreak,
    missed: answers.filter((a) => !a.correct && a.said).length,
    falseAlarms: answers.filter((a) => !a.correct && !a.said).length,
  };
}
