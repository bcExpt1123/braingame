import { shuffle, type Rng } from '../../core/utils/random';
import { paragraphsOf, passagesFor, type Passage } from './passages';
import { PASSAGES_PER_GAME, SPEED_STEPS, type PacerSettings } from './settings';

// ---------- layout ----------

export interface Line {
  words: string[];
  /** Index of the paragraph the line belongs to. */
  para: number;
  /** True for the first line of a paragraph after the first (drawn with a gap above). */
  paraStart: boolean;
}

/**
 * Greedy word wrap: each line holds as many words as fit in `maxChars` (counting one space between
 * words). A word longer than the line gets a line of its own. Paragraphs always start a new line.
 */
export function layoutLines(text: string, maxChars: number): Line[] {
  const width = Math.max(1, Math.floor(maxChars));
  const lines: Line[] = [];
  paragraphsOf(text).forEach((words, para) => {
    let cur: string[] = [];
    let len = 0;
    for (const w of words) {
      const add = cur.length ? len + 1 + w.length : w.length;
      if (cur.length && add > width) {
        lines.push({ words: cur, para, paraStart: para > 0 && !lines.some((l) => l.para === para) });
        cur = [w];
        len = w.length;
      } else {
        cur.push(w);
        len = add;
      }
    }
    if (cur.length) lines.push({ words: cur, para, paraStart: para > 0 && !lines.some((l) => l.para === para) });
  });
  return lines;
}

// ---------- timing ----------

export interface Timeline {
  /** Start time (ms from the passage start) of every word, line by line. */
  starts: number[][];
  /** Start time of every line. */
  lineStarts: number[];
  totalMs: number;
  words: number;
}

/**
 * Times the passage at `wpm` words per minute. The whole passage takes exactly words × 60000 / wpm;
 * inside it each word gets time in proportion to its length plus one (for the space), so long words
 * stay up longer than short ones, and a line takes the sum of its words.
 */
export function buildTimeline(lines: Line[], wpm: number): Timeline {
  const all = lines.flatMap((l) => l.words);
  const words = all.length;
  const totalMs = words ? (words * 60000) / Math.max(1, wpm) : 0;
  const weight = all.reduce((s, w) => s + w.length + 1, 0) || 1;
  const perUnit = totalMs / weight;
  let t = 0;
  const starts: number[][] = [];
  const lineStarts: number[] = [];
  for (const l of lines) {
    lineStarts.push(t);
    starts.push(
      l.words.map((w) => {
        const s = t;
        t += (w.length + 1) * perUnit;
        return s;
      }),
    );
  }
  return { starts, lineStarts, totalMs, words };
}

export interface Cursor {
  line: number;
  word: number;
  /** True once the whole passage has been paced. */
  done: boolean;
}

/** Which word the pacer is on `ms` after the passage started. */
export function cursorAt(tl: Timeline, ms: number): Cursor {
  const n = tl.lineStarts.length;
  if (!n) return { line: 0, word: 0, done: true };
  if (ms >= tl.totalMs) return { line: n - 1, word: tl.starts[n - 1].length - 1, done: true };
  const t = Math.max(0, ms);
  // Last line that has started.
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (tl.lineStarts[mid] <= t) lo = mid;
    else hi = mid - 1;
  }
  const ws = tl.starts[lo];
  let w = 0;
  while (w + 1 < ws.length && ws[w + 1] <= t) w++;
  return { line: lo, word: w, done: false };
}

/** Words per minute for `words` read in `ms`. */
export const wordsPerMinute = (words: number, ms: number) => (ms > 0 ? Math.round((words * 60000) / ms) : 0);

/** The highest reading speed that counts (free reading is capped here, too). */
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
  /** The pacer speed, or the measured speed in free reading. */
  wpm: number;
  readMs: number;
  right: number;
  questions: number;
}

export interface PacerState {
  passages: DealtPassage[];
  results: PassageResult[];
  /** Answers (option index) given for the current passage. */
  picks: number[];
  /** Speed for the next guided passage. */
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

export function createGame(settings: PacerSettings, rng: Rng = Math.random): PacerState {
  const picked = shuffle(passagesFor(settings.length), rng).slice(0, PASSAGES_PER_GAME);
  return { passages: picked.map((p) => deal(p, rng)), results: [], picks: [], wpm: settings.startWpm };
}

export const currentPassage = (s: PacerState) => s.passages[s.results.length];
export const isOver = (s: PacerState) => s.results.length >= s.passages.length;

/** Records one answer to the current passage. The passage is finished by `finishPassage`. */
export function pick(s: PacerState, option: number): { state: PacerState; correct?: boolean } {
  const p = currentPassage(s);
  if (!p || s.picks.length >= p.questions.length) return { state: s };
  const q = p.questions[s.picks.length];
  if (!Number.isInteger(option) || option < 0 || option >= q.options.length) return { state: s };
  return { state: { ...s, picks: [...s.picks, option] }, correct: option === q.answer };
}

/**
 * Closes the current passage once all its questions are answered. `wpm` is the speed it was read at
 * (the pacer speed, or the measured speed in free reading). With adaptive on, the next speed follows
 * the answers.
 */
export function finishPassage(s: PacerState, wpm: number, readMs: number, adaptive: boolean): { state: PacerState; result?: PassageResult } {
  const p = currentPassage(s);
  if (!p || s.picks.length < p.questions.length) return { state: s };
  const right = p.questions.filter((q, i) => s.picks[i] === q.answer).length;
  const result: PassageResult = { wpm: Math.min(MAX_WPM, Math.max(0, Math.round(wpm))), readMs: Math.round(readMs), right, questions: p.questions.length };
  return {
    state: { ...s, results: [...s.results, result], picks: [], wpm: adaptive ? nextWpm(s.wpm, right, p.questions.length) : s.wpm },
    result,
  };
}

export interface PacerSummary {
  passages: number;
  right: number;
  questions: number;
  /** Mean words per minute over the passages read. */
  wpm: number;
  /** Share of questions right, 0–1. */
  share: number;
  topWpm: number;
}

export function summarize(results: PassageResult[]): PacerSummary {
  const right = results.reduce((s, r) => s + r.right, 0);
  const questions = results.reduce((s, r) => s + r.questions, 0);
  return {
    passages: results.length,
    right,
    questions,
    wpm: results.length ? Math.round(results.reduce((s, r) => s + r.wpm, 0) / results.length) : 0,
    share: questions ? right / questions : 0,
    topWpm: results.reduce((m, r) => Math.max(m, r.wpm), 0),
  };
}
