import { median, round as roundTo } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import type { PantryCountSettings } from './settings';

export const ITEMS = ['tomato', 'lemon', 'egg', 'can', 'loaf'] as const;
export type ItemId = (typeof ITEMS)[number];
export const ITEM_NAMES: Record<ItemId, string> = { tomato: 'Tomato', lemon: 'Lemon', egg: 'Egg', can: 'Can', loaf: 'Loaf' };
export const PLURAL: Record<ItemId, string> = { tomato: 'tomatoes', lemon: 'lemons', egg: 'eggs', can: 'cans', loaf: 'loaves' };

/** Never more than this many of one item in the box, so every answer is one key (0–9). */
export const MAX_COUNT = 9;
/** Chance that a move takes an item out: lower while the box holds only one or two items, so it fills up first. */
export function removeChance(total: number): number {
  return total >= 3 ? 0.45 : total >= 1 ? 0.2 : 0;
}

export interface Move {
  item: ItemId;
  /** +1 put in, −1 taken out. */
  delta: 1 | -1;
}

export type Counts = Record<ItemId, number>;

export interface Round {
  items: ItemId[];
  moves: Move[];
  /** The item asked about at the end. */
  asked: ItemId;
  /** What is in the box after the last move. */
  counts: Counts;
}

export function emptyCounts(): Counts {
  return { tomato: 0, lemon: 0, egg: 0, can: 0, loaf: 0 };
}

/** Counts after the first `n` moves. */
export function countsAfter(moves: readonly Move[], n = moves.length): Counts {
  const c = emptyCounts();
  for (const m of moves.slice(0, n)) c[m.item] += m.delta;
  return c;
}

/**
 * Deals one round. The box starts empty; each move puts an item in or takes one out. The box never
 * holds a negative count or more than {@link MAX_COUNT} of an item. The question is about an item
 * that moved at least once, preferring one that was also taken out (that's the part to keep track of).
 */
export function createRound(settings: Pick<PantryCountSettings, 'types' | 'events'>, rng: Rng = Math.random): Round {
  const items = shuffle(ITEMS, rng).slice(0, settings.types);
  const counts = emptyCounts();
  const moves: Move[] = [];
  for (let i = 0; i < settings.events; i++) {
    const inBox = items.filter((it) => counts[it] > 0);
    const canAdd = items.filter((it) => counts[it] < MAX_COUNT);
    const total = items.reduce((sum, it) => sum + counts[it], 0);
    const remove = inBox.length > 0 && (canAdd.length === 0 || rng() < removeChance(total));
    const from = remove ? inBox : canAdd;
    const item = from[randomInt(from.length, rng)];
    const delta = remove ? -1 : 1;
    counts[item] += delta;
    moves.push({ item, delta });
  }
  const moved = items.filter((it) => moves.some((m) => m.item === it));
  const removed = moved.filter((it) => moves.some((m) => m.item === it && m.delta < 0));
  const pool = removed.length > 0 && rng() < 0.75 ? removed : moved;
  return { items, moves, asked: pool[randomInt(pool.length, rng)], counts };
}

export interface Answer {
  round: number;
  item: ItemId;
  said: number;
  actual: number;
  correct: boolean;
  rtMs: number;
}

export function answerRound(r: Round, roundNo: number, said: number, rtMs: number): Answer {
  const actual = r.counts[r.asked];
  return { round: roundNo, item: r.asked, said, actual, correct: said === actual, rtMs: Math.max(0, Math.round(rtMs)) };
}

/** "+tomato +egg −tomato", for the log. */
export function describeMoves(moves: readonly Move[]): string {
  return moves.map((m) => `${m.delta > 0 ? '+' : '−'}${m.item}`).join(' ');
}

export interface PantrySummary {
  rounds: number;
  correct: number;
  accuracy: number;
  /** Median time to answer, right answers only, ms (0 if none). */
  medianMs: number;
  /** Answers that were one off. */
  offByOne: number;
}

export function summarize(answers: readonly Answer[]): PantrySummary {
  const right = answers.filter((a) => a.correct);
  return {
    rounds: answers.length,
    correct: right.length,
    accuracy: answers.length ? roundTo((right.length / answers.length) * 100) : 0,
    medianMs: Math.round(median(right.map((a) => a.rtMs))),
    offByOne: answers.filter((a) => Math.abs(a.said - a.actual) === 1).length,
  };
}
