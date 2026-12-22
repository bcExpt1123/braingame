import { randomInt, type Rng } from '../../core/utils/random';
import type { Content } from './settings';

/** Letters that are easy to tell apart at a glance (no I, O, Q or similar pairs). */
export const LETTERS = 'ACDEFGHJKLMNPRSTUVWXYZ'.split('');

/** One item of the given content: a digit, a letter or a two-digit number. */
export function randomItem(content: Content, rng: Rng = Math.random): string {
  if (content === 'digits') return String(randomInt(10, rng));
  if (content === 'letters') return LETTERS[randomInt(LETTERS.length, rng)];
  return String(10 + randomInt(90, rng));
}

export const itemLength = (content: Content) => (content === 'numbers' ? 2 : 1);

/** The narrowest gap, in letter widths between the inner ends of the two items. */
export const MIN_GAP = 2;
export const MAX_GAP = 44;

/** Widest gap that fits a field `fieldCh` letter widths across, with both items and a margin. */
export function maxFitGap(fieldCh: number, content: Content): number {
  return Math.max(MIN_GAP + 2, Math.min(MAX_GAP, Math.floor(fieldCh) - 2 * itemLength(content) - 2));
}

/** Gaps for each row, widening evenly from the narrowest to the widest that fits. */
export function rowGaps(rows: number, widest: number): number[] {
  if (rows <= 1) return [widest];
  return Array.from({ length: rows }, (_, i) => Math.round(MIN_GAP + ((widest - MIN_GAP) * i) / (rows - 1)));
}

export interface Row {
  left: string;
  right: string;
  gap: number;
}

/** A pyramid: each row wider than the one above, the two ends never the same item. */
export function makePyramid(content: Content, gaps: readonly number[], rng: Rng = Math.random): Row[] {
  return gaps.map((gap) => {
    const left = randomItem(content, rng);
    let right = randomItem(content, rng);
    while (right === left) right = randomItem(content, rng);
    return { left, right, gap };
  });
}

/** Typed answers: letters in any case, spaces ignored. */
export const clean = (s: string) => s.replace(/\s+/g, '').toUpperCase();

export interface RowAnswer {
  pyramid: number;
  row: number;
  gap: number;
  left: string;
  right: string;
  saidLeft: string;
  saidRight: string;
  leftOk: boolean;
  rightOk: boolean;
}

export function answerRow(r: Row, pyramid: number, row: number, saidLeft: string, saidRight: string): RowAnswer {
  const l = clean(saidLeft);
  const rr = clean(saidRight);
  return { pyramid, row, gap: r.gap, left: r.left, right: r.right, saidLeft: l, saidRight: rr, leftOk: l === r.left, rightOk: rr === r.right };
}

/** Points for one end: 5, plus 1 for every 4 letter widths of gap. */
export const endPoints = (gap: number) => 5 + Math.floor(gap / 4);
export const BOTH_BONUS = 5;

export function rowPoints(a: RowAnswer): number {
  const ends = (a.leftOk ? 1 : 0) + (a.rightOk ? 1 : 0);
  return ends * endPoints(a.gap) + (a.leftOk && a.rightOk ? BOTH_BONUS : 0);
}

export interface PyramidSummary {
  rows: number;
  ends: number;
  bothRows: number;
  points: number;
  /** Widest gap with both ends right; 0 if none. */
  widestBoth: number;
  leftRight: number;
  rightRight: number;
}

export function summarize(answers: readonly RowAnswer[]): PyramidSummary {
  return {
    rows: answers.length,
    ends: answers.reduce((s, a) => s + (a.leftOk ? 1 : 0) + (a.rightOk ? 1 : 0), 0),
    bothRows: answers.filter((a) => a.leftOk && a.rightOk).length,
    points: answers.reduce((s, a) => s + rowPoints(a), 0),
    widestBoth: answers.reduce((m, a) => (a.leftOk && a.rightOk ? Math.max(m, a.gap) : m), 0),
    leftRight: answers.filter((a) => a.leftOk).length,
    rightRight: answers.filter((a) => a.rightOk).length,
  };
}
