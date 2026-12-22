import { shuffle, type Rng } from '../../core/utils/random';
import { paragraphsOf, passagesFor, type Passage } from './passages';
import { SPEED_STEPS, type WordStreamSettings } from './settings';

// ---------- chunks ----------

export type Pause = 'none' | 'clause' | 'sentence' | 'paragraph';

export interface Chunk {
  words: string[];
  /** The pause after the chunk: a clause or sentence end, or the end of a paragraph. */
  pause: Pause;
}

const SENTENCE_END = /[.!?]["'”’)\]]*$/;
const CLAUSE_END = /[,;:—–]["'”’)\]]*$/;

export const pauseAfter = (word: string): Pause => (SENTENCE_END.test(word) ? 'sentence' : CLAUSE_END.test(word) ? 'clause' : 'none');

/**
 * Splits the passage into chunks of up to `size` words. A chunk ends early at a sentence or clause
 * end, so a group of words never runs across a full stop or a comma, and never across a paragraph.
 */
export function chunkText(text: string, size: number): Chunk[] {
  const n = Math.max(1, Math.floor(size));
  const chunks: Chunk[] = [];
  for (const para of paragraphsOf(text)) {
    let cur: string[] = [];
    para.forEach((w, i) => {
      cur.push(w);
      const p = pauseAfter(w);
      const last = i === para.length - 1;
      if (last || p !== 'none' || cur.length >= n) {
        chunks.push({ words: cur, pause: last ? 'paragraph' : p });
        cur = [];
      }
    });
  }
  return chunks;
}

// ---------- timing ----------

/** Extra time after a chunk, in word lengths. */
export const PAUSE_WEIGHT: Record<Pause, number> = { none: 0, clause: 0.5, sentence: 1, paragraph: 1.5 };

/** Letters in a word, without punctuation. */
const letters = (w: string) => w.replace(/[^\p{L}\p{N}]/gu, '').length;

/** A word's time in word lengths: 1, plus a little for each letter past six (up to +0.6). */
export function wordWeight(w: string): number {
  return 1 + Math.min(0.6, Math.max(0, letters(w) - 6) * 0.08);
}

export const chunkWeight = (c: Chunk) => c.words.reduce((s, w) => s + wordWeight(w), 0) + PAUSE_WEIGHT[c.pause];

export interface Timeline {
  /** Start time (ms from the passage start) of every chunk. */
  starts: number[];
  durations: number[];
  totalMs: number;
  words: number;
}

/**
 * Times the passage at `wpm` words per minute. The whole passage takes exactly words × 60000 / wpm;
 * inside it each chunk gets time in proportion to its weight, so long words, sentence ends and
 * paragraph ends stay up a little longer than plain short words.
 */
export function buildTimeline(chunks: Chunk[], wpm: number): Timeline {
  const words = chunks.reduce((s, c) => s + c.words.length, 0);
  const totalMs = words ? (words * 60000) / Math.max(1, wpm) : 0;
  const weights = chunks.map(chunkWeight);
  const sum = weights.reduce((s, w) => s + w, 0) || 1;
  const starts: number[] = [];
  const durations: number[] = [];
  let t = 0;
  for (const w of weights) {
    const d = (w / sum) * totalMs;
    starts.push(t);
    durations.push(d);
    t += d;
  }
  return { starts, durations, totalMs, words };
}

/** Index of the chunk on screen `ms` after the passage started; `starts.length` once it is over. */
export function chunkAt(tl: Timeline, ms: number): number {
  const n = tl.starts.length;
  if (!n || ms >= tl.totalMs) return n;
  const t = Math.max(0, ms);
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (tl.starts[mid] <= t) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}


export const MIN_WPM = SPEED_STEPS[0];
export const MAX_WPM = SPEED_STEPS[SPEED_STEPS.length - 1];

// ---------- adaptive speed ----------

/** Index of the speed step closest to `wpm`. */
export function stepIndex(wpm: number): number {
  let best = 0;
  SPEED_STEPS.forEach((s, i) => {
    if (Math.abs(s - wpm) < Math.abs(SPEED_STEPS[best] - wpm)) best = i;
  });
  return best;
}

/** All right: one step faster. One wrong: same speed. More wrong: one step slower. */
export function nextWpm(wpm: number, right: number, of: number): number {
  const i = stepIndex(wpm);
  const wrong = of - right;
  if (wrong === 0) return SPEED_STEPS[Math.min(SPEED_STEPS.length - 1, i + 1)];
  if (wrong >= 2) return SPEED_STEPS[Math.max(0, i - 1)];
  return SPEED_STEPS[i];
}

/** A passage counts as understood with at least this share of its questions right. */
export const GOOD_SHARE = 2 / 3;

// ---------- game ----------

export interface DealtQuestion {
  q: string;
  options: string[];
  answer: number;
}

export interface DealtPassage extends Omit<Passage, 'questions'> {
  questions: DealtQuestion[];
}

export interface PassageResult {
  wpm: number;
  right: number;
  questions: number;
}

export interface StreamState {
  passages: DealtPassage[];
  results: PassageResult[];
  /** Answers (option index) given for the current passage. */
  picks: number[];
  /** Speed for the next passage. */
  wpm: number;
}

export function deal(p: Passage, rng: Rng = Math.random): DealtPassage {
  return {
    ...p,
    questions: p.questions.map((q) => {
      const order = shuffle(q.options.map((_, i) => i), rng);
      return { q: q.q, options: order.map((i) => q.options[i]), answer: order.indexOf(0) };
    }),
  };
}

export function createGame(settings: WordStreamSettings, rng: Rng = Math.random): StreamState {
  const picked = shuffle(passagesFor(settings.difficulty), rng).slice(0, settings.passages);
  return { passages: picked.map((p) => deal(p, rng)), results: [], picks: [], wpm: settings.startWpm };
}

export const currentPassage = (s: StreamState) => s.passages[s.results.length];
export const isOver = (s: StreamState) => s.results.length >= s.passages.length;

/** Records one answer to the current passage. The passage is closed by `finishPassage`. */
export function pick(s: StreamState, option: number): { state: StreamState; correct?: boolean } {
  const p = currentPassage(s);
  if (!p || s.picks.length >= p.questions.length) return { state: s };
  const q = p.questions[s.picks.length];
  if (!Number.isInteger(option) || option < 0 || option >= q.options.length) return { state: s };
  return { state: { ...s, picks: [...s.picks, option] }, correct: option === q.answer };
}

/** Closes the current passage once all its questions are answered; with adaptive on, the next speed follows the answers. */
export function finishPassage(s: StreamState, adaptive: boolean): { state: StreamState; result?: PassageResult } {
  const p = currentPassage(s);
  if (!p || s.picks.length < p.questions.length) return { state: s };
  const right = p.questions.filter((q, i) => s.picks[i] === q.answer).length;
  const result: PassageResult = { wpm: s.wpm, right, questions: p.questions.length };
  return {
    state: { ...s, results: [...s.results, result], picks: [], wpm: adaptive ? nextWpm(s.wpm, right, p.questions.length) : s.wpm },
    result,
  };
}

export interface StreamSummary {
  passages: number;
  right: number;
  questions: number;
  /** Mean words per minute over the passages. */
  wpm: number;
  /** Share of questions right, 0–1. */
  share: number;
  /** Fastest speed of a passage with at least two thirds right; 0 if none. */
  topGoodWpm: number;
}

export function summarize(results: PassageResult[]): StreamSummary {
  const right = results.reduce((s, r) => s + r.right, 0);
  const questions = results.reduce((s, r) => s + r.questions, 0);
  return {
    passages: results.length,
    right,
    questions,
    wpm: results.length ? Math.round(results.reduce((s, r) => s + r.wpm, 0) / results.length) : 0,
    share: questions ? right / questions : 0,
    topGoodWpm: results.reduce((m, r) => (r.questions && r.right / r.questions >= GOOD_SHARE - 1e-9 ? Math.max(m, r.wpm) : m), 0),
  };
}
