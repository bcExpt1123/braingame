import { pickUnique, shuffle, type Rng } from '../../core/utils/random';
import { editDistance } from '../wordpairs/engine';
import { ITEMS } from './items';
import type { RecallOrder } from './settings';

/** Indexes into ITEMS, one per stop along the route (stop i holds items[i]). */
export type Walk = number[];

export const dealWalk = (stops: number, rng: Rng = Math.random): Walk => pickUnique(ITEMS.map((_, i) => i), stops, rng);

/** The order the stops are asked in. */
export function recallOrder(stops: number, order: RecallOrder, rng: Rng = Math.random): number[] {
  const fwd = Array.from({ length: stops }, (_, i) => i);
  if (order === 'forward') return fwd;
  if (order === 'backward') return fwd.reverse();
  return shuffle(fwd, rng);
}

export const OPTION_COUNT = 6;

/**
 * Choices for a stop: its item, up to three other items from this walk (so a mix-up of places is
 * possible) and items that weren't on the walk at all.
 */
export function optionsFor(walk: Walk, stop: number, rng: Rng = Math.random): number[] {
  const own = walk[stop];
  const others = shuffle(walk.filter((_, i) => i !== stop), rng).slice(0, Math.min(3, walk.length - 1));
  const outside = shuffle(ITEMS.map((_, i) => i).filter((i) => !walk.includes(i)), rng).slice(0, OPTION_COUNT - 1 - others.length);
  return shuffle([own, ...others, ...outside], rng);
}

/** Matches a typed answer to an item: exact, or one letter off for names of 5 letters or more. */
export function matchTyped(typed: string): number | null {
  const t = typed.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!t) return null;
  const exact = ITEMS.findIndex((it) => it.name === t || it.name.replace('-', '') === t.replace('-', ''));
  if (exact >= 0) return exact;
  const near = ITEMS.map((it, i) => (it.name.length >= 5 && editDistance(t, it.name) <= 1 ? i : -1)).filter((i) => i >= 0);
  return near.length === 1 ? near[0] : null;
}

export type Verdict = 'right' | 'elsewhere' | 'wrong';

/** Right item at this stop, an item from another stop, or not from the walk at all. */
export function judge(walk: Walk, stop: number, item: number | null): Verdict {
  if (item == null) return 'wrong';
  if (walk[stop] === item) return 'right';
  return walk.includes(item) ? 'elsewhere' : 'wrong';
}

export const RIGHT_POINTS = 10;
export const ELSEWHERE_POINTS = 3;
export const pointsFor = (v: Verdict) => (v === 'right' ? RIGHT_POINTS : v === 'elsewhere' ? ELSEWHERE_POINTS : 0);

export interface Answer {
  stop: number;
  item: number | null;
  typed?: string;
  verdict: Verdict;
  rtMs: number;
}

export interface Summary {
  stops: number;
  right: number;
  elsewhere: number;
  wrong: number;
  points: number;
  /** Right answers per room, in route order. */
  byRoom: { room: string; right: number; total: number }[];
}

export function summarize(answers: readonly Answer[], roomOf: (stop: number) => string): Summary {
  const rooms: { room: string; right: number; total: number }[] = [];
  for (const a of [...answers].sort((x, y) => x.stop - y.stop)) {
    const name = roomOf(a.stop);
    let g = rooms.find((x) => x.room === name);
    if (!g) rooms.push((g = { room: name, right: 0, total: 0 }));
    g.total++;
    if (a.verdict === 'right') g.right++;
  }
  return {
    stops: answers.length,
    right: answers.filter((a) => a.verdict === 'right').length,
    elsewhere: answers.filter((a) => a.verdict === 'elsewhere').length,
    wrong: answers.filter((a) => a.verdict === 'wrong').length,
    points: answers.reduce((s, a) => s + pointsFor(a.verdict), 0),
    byRoom: rooms,
  };
}
