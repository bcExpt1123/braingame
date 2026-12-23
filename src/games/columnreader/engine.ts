import { shuffle, type Rng } from '../../core/utils/random';
import { paragraphsOf, passagesFor } from '../wordstream/passages';
import { deal, GOOD_SHARE, type DealtPassage } from '../wordstream/engine';
import { lengthOf, MAX_WIDTH, MIN_WIDTH, PASSAGES_PER_GAME, type ColumnReaderSettings } from './settings';

// ---------- line breaking ----------

export interface Line {
  words: string[];
  /** True for the first line of a paragraph after the first (drawn with a gap above). */
  paraStart: boolean;
}

/** Short words that usually start a phrase: a good place to begin a new line. */
const PHRASE_START = new Set(
  'and but or nor so yet that which who whose when where while because although though if unless as of in on at to for from with without by into onto over under after before since until than then the a an its their his her our'.split(' '),
);
/** Words that lean on the next word, so a line should not end with them. */
const LEANS_FORWARD = new Set('a an the of in on at to for from with by into onto and or but nor that which who whose its their his her our my your'.split(' '));
const bare = (w: string) => w.toLowerCase().replace(/[^\p{L}]/gu, '');
const endsSentence = (w: string) => /[.!?]["'”’)\]]*$/.test(w);
const endsClause = (w: string) => /[,;:—–]["'”’)\]]*$/.test(w);

/**
 * How good a break is after `line` (the words of the candidate line), before `next` (the first word
 * of the following line, if any), for a target of `width` words.
 */
export function breakScore(line: string[], next: string | undefined, width: number, left: number): number {
  const last = line[line.length - 1];
  let s = -Math.abs(line.length - width) * 1.2;
  if (endsSentence(last)) s += 3;
  else if (endsClause(last)) s += 2;
  else if (next && PHRASE_START.has(bare(next))) s += 1;
  if (LEANS_FORWARD.has(bare(last)) && !endsClause(last)) s -= 1.5;
  // Leaving a single word for the last line of the paragraph looks stranded.
  if (left === 1 && width > 1) s -= 2;
  return s;
}

/**
 * Breaks the text into lines of about `width` words. Each line holds width − 1 to width + 1 words
 * (exactly one word for width 1; the last line of a paragraph may be shorter), and among those the
 * break goes after a full stop or comma, or before a word that starts a phrase, where it can.
 */
export function breakLines(text: string, width: number): Line[] {
  const w = Math.max(1, Math.floor(width));
  const lo = Math.max(1, w - 1);
  const hi = w === 1 ? 1 : w + 1;
  const lines: Line[] = [];
  paragraphsOf(text).forEach((words, para) => {
    let i = 0;
    let first = true;
    while (i < words.length) {
      const rest = words.length - i;
      let take = rest;
      if (rest > w) {
        let best = -Infinity;
        for (let k = lo; k <= Math.min(hi, rest); k++) {
          const s = breakScore(words.slice(i, i + k), words[i + k], w, rest - k) - (k === w ? 0 : 0.01);
          if (s > best) {
            best = s;
            take = k;
          }
        }
      }
      lines.push({ words: words.slice(i, i + take), paraStart: para > 0 && first });
      first = false;
      i += take;
    }
  });
  return lines;
}

// ---------- timing ----------

/** Index of the current line `ms` after the passage started; -1 before, `lines` once it is over. */
export function lineAt(lines: number, lineMs: number, ms: number): number {
  if (ms < 0) return -1;
  return Math.min(lines, Math.floor(ms / Math.max(1, lineMs)));
}

/** The reading speed a width and pace come to. */
export const wpmFor = (width: number, lineMs: number) => Math.round((width * 60000) / Math.max(1, lineMs));

// ---------- adaptive width ----------

/** All right: one word wider. One wrong: same width. More wrong: one word narrower. */
export function nextWidth(width: number, right: number, of: number): number {
  const wrong = of - right;
  if (wrong === 0) return Math.min(MAX_WIDTH, width + 1);
  if (wrong >= 2) return Math.max(MIN_WIDTH, width - 1);
  return width;
}

// ---------- game ----------

export interface PassageResult {
  width: number;
  right: number;
  questions: number;
}

export interface ColumnState {
  passages: DealtPassage[];
  results: PassageResult[];
  picks: number[];
  /** Words per line for the next passage. */
  width: number;
}

export function createGame(settings: ColumnReaderSettings, rng: Rng = Math.random): ColumnState {
  const picked = shuffle(passagesFor(lengthOf(settings.length).difficulty), rng).slice(0, PASSAGES_PER_GAME);
  return { passages: picked.map((p) => deal(p, rng)), results: [], picks: [], width: settings.startWidth };
}

export const currentPassage = (s: ColumnState) => s.passages[s.results.length];
export const isOver = (s: ColumnState) => s.results.length >= s.passages.length;

export function pick(s: ColumnState, option: number): { state: ColumnState; correct?: boolean } {
  const p = currentPassage(s);
  if (!p || s.picks.length >= p.questions.length) return { state: s };
  const q = p.questions[s.picks.length];
  if (!Number.isInteger(option) || option < 0 || option >= q.options.length) return { state: s };
  return { state: { ...s, picks: [...s.picks, option] }, correct: option === q.answer };
}

export function finishPassage(s: ColumnState, adaptive: boolean): { state: ColumnState; result?: PassageResult } {
  const p = currentPassage(s);
  if (!p || s.picks.length < p.questions.length) return { state: s };
  const right = p.questions.filter((q, i) => s.picks[i] === q.answer).length;
  const result: PassageResult = { width: s.width, right, questions: p.questions.length };
  return {
    state: { ...s, results: [...s.results, result], picks: [], width: adaptive ? nextWidth(s.width, right, p.questions.length) : s.width },
    result,
  };
}

export interface ColumnSummary {
  passages: number;
  right: number;
  questions: number;
  /** Mean words per line over the passages, to one decimal. */
  width: number;
  share: number;
  /** Widest column of a passage with at least two thirds right; 0 if none. */
  topGoodWidth: number;
}

export function summarize(results: PassageResult[]): ColumnSummary {
  const right = results.reduce((s, r) => s + r.right, 0);
  const questions = results.reduce((s, r) => s + r.questions, 0);
  return {
    passages: results.length,
    right,
    questions,
    width: results.length ? Math.round((results.reduce((s, r) => s + r.width, 0) / results.length) * 10) / 10 : 0,
    share: questions ? right / questions : 0,
    topGoodWidth: results.reduce((m, r) => (r.questions && r.right / r.questions >= GOOD_SHARE - 1e-9 ? Math.max(m, r.width) : m), 0),
  };
}
