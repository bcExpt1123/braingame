import { shuffle, type Rng } from '../../core/utils/random';
import type { Direction } from './settings';
import { PAIR_WORDS, related } from './words';

export interface Pair {
  a: string;
  b: string;
}

/** Deals `count` pairs of different words, never pairing two related words. */
export function makePairs(count: number, rng: Rng = Math.random): Pair[] {
  for (let attempt = 0; attempt < 50; attempt++) {
    const pool = shuffle(PAIR_WORDS, rng);
    const used = new Set<string>();
    const pairs: Pair[] = [];
    for (const a of pool) {
      if (pairs.length >= count) break;
      if (used.has(a)) continue;
      const b = pool.find((w) => !used.has(w) && w !== a && !related(a, w));
      if (!b) continue;
      used.add(a);
      used.add(b);
      pairs.push({ a, b });
    }
    if (pairs.length === count) return pairs;
  }
  throw new Error('not enough unrelated words');
}

/** One question: a pair asked forward (show a, find b) or backward (show b, find a). */
export interface Item {
  pair: number;
  back: boolean;
}

export const itemKey = (it: Item) => `${it.pair}${it.back ? 'b' : 'f'}`;
export const cueOf = (pairs: readonly Pair[], it: Item) => (it.back ? pairs[it.pair].b : pairs[it.pair].a);
export const targetOf = (pairs: readonly Pair[], it: Item) => (it.back ? pairs[it.pair].a : pairs[it.pair].b);

/** Every question of a game: each pair forward, and with both ways also backward. */
export function allItems(pairs: number, direction: Direction): Item[] {
  const out: Item[] = [];
  for (let i = 0; i < pairs; i++) {
    out.push({ pair: i, back: false });
    if (direction === 'both') out.push({ pair: i, back: true });
  }
  return out;
}

/** Shuffles a round so no pair is asked twice in a row where that can be avoided. */
export function orderRound(items: readonly Item[], rng: Rng = Math.random): Item[] {
  let best = shuffle(items, rng);
  const repeats = (xs: Item[]) => xs.filter((x, i) => i > 0 && xs[i - 1].pair === x.pair).length;
  for (let k = 0; k < 30 && repeats(best) > 0; k++) {
    const next = shuffle(items, rng);
    if (repeats(next) < repeats(best)) best = next;
  }
  return best;
}

export const OPTION_COUNT = 4;

/** Pick mode: the right word plus other words from the same side of the pairs, shuffled. */
export function optionsFor(pairs: readonly Pair[], it: Item, rng: Rng = Math.random): string[] {
  const target = targetOf(pairs, it);
  const side = pairs.map((p) => (it.back ? p.a : p.b)).filter((w) => w !== target);
  return shuffle([target, ...shuffle(side, rng).slice(0, OPTION_COUNT - 1)], rng);
}

/** Edit distance between two short words. */
export function editDistance(a: string, b: string): number {
  const d = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0];
    d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return d[b.length];
}

export type Match = 'exact' | 'close' | 'wrong';

/** Type mode: exact, or one letter off for words of five letters or more, counts as right. */
export function matchTyped(typed: string, target: string): Match {
  const t = typed.trim().toLowerCase();
  if (t === target) return 'exact';
  if (target.length >= 5 && t.length > 0 && editDistance(t, target) <= 1) return 'close';
  return 'wrong';
}

/** After this many misses a question is shown with its answer and not asked again. */
export const MAX_TRIES = 4;

export interface Progress {
  /** Questions still to ask this round, in order. */
  queue: Item[];
  /** Questions missed this round; they come back next round. */
  missed: Item[];
  round: number;
  /** Tries so far per question key. */
  tries: Record<string, number>;
  /** Try on which each question was got right (0 = never). */
  learned: Record<string, number>;
}

export function startProgress(items: readonly Item[], rng: Rng = Math.random): Progress {
  return { queue: orderRound(items, rng), missed: [], round: 1, tries: {}, learned: {} };
}

/** Records an answer to the first question in the queue. */
export function answer(p: Progress, correct: boolean): Progress {
  const it = p.queue[0];
  if (!it) return p;
  const k = itemKey(it);
  const tries = (p.tries[k] ?? 0) + 1;
  const giveUp = !correct && tries >= MAX_TRIES;
  return {
    ...p,
    queue: p.queue.slice(1),
    missed: correct || giveUp ? p.missed : [...p.missed, it],
    tries: { ...p.tries, [k]: tries },
    learned: { ...p.learned, [k]: correct ? tries : giveUp ? 0 : (p.learned[k] ?? 0) },
  };
}

/** True when the round is over and some questions were missed: time to review them and go again. */
export const needsReview = (p: Progress) => p.queue.length === 0 && p.missed.length > 0;
export const isDone = (p: Progress) => p.queue.length === 0 && p.missed.length === 0;

export function nextRound(p: Progress, rng: Rng = Math.random): Progress {
  return { ...p, queue: orderRound(p.missed, rng), missed: [], round: p.round + 1 };
}

/** Points for a question by the try it was got right on. */
export const TRY_POINTS = [20, 10, 5, 2] as const;
export const pointsForTry = (t: number) => (t >= 1 ? TRY_POINTS[Math.min(t, TRY_POINTS.length) - 1] : 0);

export interface PairsSummary {
  questions: number;
  firstTry: number;
  later: number;
  never: number;
  points: number;
  rounds: number;
}

export function summarize(p: Progress, items: readonly Item[]): PairsSummary {
  let firstTry = 0;
  let later = 0;
  let never = 0;
  let points = 0;
  for (const it of items) {
    const t = p.learned[itemKey(it)] ?? 0;
    if (t === 1) firstTry++;
    else if (t > 1) later++;
    else if ((p.tries[itemKey(it)] ?? 0) >= MAX_TRIES) never++;
    points += pointsForTry(t);
  }
  return { questions: items.length, firstTry, later, never, points, rounds: p.round };
}
