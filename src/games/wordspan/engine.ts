import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import type { Question } from './settings';
import { wordsOfLength } from './words';

// ---------- gap ----------

/** Gap steps: letter widths of blank space between the inner ends of the two words. */
export const GAPS = [2, 4, 6, 8, 10, 12, 15, 18, 21, 25, 30, 35, 40] as const;
export const START_LEVEL = 1;

/** Room needed on each side of the words, in letter widths. */
export const SIDE_MARGIN = 1;

/** Highest gap level that fits a field `fieldCh` letter widths wide with words of `len` letters (at least level 0). */
export function maxFitLevel(fieldCh: number, len: number): number {
  const room = Math.floor(fieldCh) - 2 * len - 2 * SIDE_MARGIN;
  let lv = 0;
  GAPS.forEach((g, i) => {
    if (g <= room) lv = i;
  });
  return lv;
}

export interface Staircase {
  level: number;
  /** Right answers in a row at this level. */
  streak: number;
}

/** Two right in a row: one step wider. Wrong: one step narrower. Never past `maxLevel`. */
export function stepStaircase(s: Staircase, correct: boolean, maxLevel: number = GAPS.length - 1): Staircase {
  const cap = Math.max(0, Math.min(GAPS.length - 1, maxLevel));
  if (!correct) return { level: Math.max(0, Math.min(cap, s.level) - 1), streak: 0 };
  if (s.streak + 1 >= 2) return { level: Math.min(cap, s.level + 1), streak: 0 };
  return { level: Math.min(cap, s.level), streak: s.streak + 1 };
}

// ---------- trials ----------

export interface Trial {
  left: string;
  right: string;
  /** Gap in letter widths. */
  gap: number;
  /** "Which words" only: six words to pick from, in alphabetical order, holding both words shown. */
  options: string[];
}

export const OPTION_COUNT = 6;

/**
 * Deals a trial. Same or different: half the time the two words are the same; otherwise the right
 * word has the same length and, where possible, the same first letter, so a glance at the first
 * letter is not enough. Which words: two different words plus four more of the same length.
 */
export function createTrial(question: Question, len: number, gap: number, rng: Rng = Math.random, avoid: readonly string[] = []): Trial {
  const pool = wordsOfLength(len);
  const fresh = pool.filter((w) => !avoid.includes(w));
  const src = fresh.length ? fresh : pool;
  const left = src[randomInt(src.length, rng)];
  if (question === 'same') {
    if (rng() < 0.5) return { left, right: left, gap, options: [] };
    const others = pool.filter((w) => w !== left);
    const sameStart = others.filter((w) => w[0] === left[0]);
    const from = sameStart.length ? sameStart : others;
    return { left, right: from[randomInt(from.length, rng)], gap, options: [] };
  }
  const rest = shuffle(
    pool.filter((w) => w !== left),
    rng,
  );
  const right = rest[0];
  const options = [left, right, ...rest.slice(1, OPTION_COUNT - 1)].sort();
  return { left, right, gap, options };
}

export const isSame = (t: Trial) => t.left === t.right;

export interface Answer {
  n: number;
  gap: number;
  left: string;
  right: string;
  correct: boolean;
  /** Same or different: what was said. */
  saidSame?: boolean;
  /** Which words: the two picked. */
  picked?: string[];
  /** Which words: how many of the two were right. */
  found?: number;
}

export function answerSame(t: Trial, n: number, saidSame: boolean): Answer {
  return { n, gap: t.gap, left: t.left, right: t.right, saidSame, correct: saidSame === isSame(t) };
}

export function answerWhich(t: Trial, n: number, picked: string[]): Answer {
  const found = [t.left, t.right].filter((w) => picked.includes(w)).length;
  return { n, gap: t.gap, left: t.left, right: t.right, picked: [...picked], found, correct: found === 2 && picked.length === 2 };
}

// ---------- summary ----------

/** A gap counts as read reliably with at least this many flashes at it or wider… */
export const RELIABLE_MIN = 3;
/** …and at least this share of them right. */
export const RELIABLE_SHARE = 2 / 3;

export interface SpanSummary {
  trials: number;
  right: number;
  /** Widest gap with at least 3 flashes at that gap or wider and 2 of 3 of them right; 0 if none. */
  reliableGap: number;
  widestRight: number;
  /** Sum of the gaps of the right answers. */
  gapSum: number;
}

export function summarize(answers: readonly Answer[]): SpanSummary {
  const right = answers.filter((a) => a.correct);
  let reliableGap = 0;
  for (const g of GAPS) {
    const at = answers.filter((a) => a.gap >= g);
    if (at.length >= RELIABLE_MIN && at.filter((a) => a.correct).length / at.length >= RELIABLE_SHARE - 1e-9) reliableGap = g;
  }
  return {
    trials: answers.length,
    right: right.length,
    reliableGap,
    widestRight: right.reduce((m, a) => Math.max(m, a.gap), 0),
    gapSum: right.reduce((s, a) => s + a.gap, 0),
  };
}
