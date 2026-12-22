import { median } from '../../core/trials/stats';
import { pickUnique, shuffle, type Rng } from '../../core/utils/random';
import { MAX_FLASH_MS, MIN_FLASH_MS } from './settings';

export const SYMBOLS = ['circle', 'square', 'triangle', 'diamond', 'star', 'cross', 'ring', 'hexagon', 'bars'] as const;
export type SymbolId = (typeof SYMBOLS)[number];

/** Twelve card spots around the edge of a 120 × 80 field, clockwise from the top left. */
export const SPOT_XY: readonly { x: number; y: number }[] = [
  { x: -45, y: -29 },
  { x: -15, y: -29 },
  { x: 15, y: -29 },
  { x: 45, y: -29 },
  { x: 51, y: -9 },
  { x: 51, y: 9 },
  { x: 45, y: 29 },
  { x: 15, y: 29 },
  { x: -15, y: 29 },
  { x: -45, y: 29 },
  { x: -51, y: 9 },
  { x: -51, y: -9 },
];

/** Right answer: the next flash is this much shorter; wrong: this much longer. */
export const FASTER = 0.85;
export const SLOWER = 1.2;

export interface Card {
  spot: number;
  symbol: SymbolId;
}

export interface Trial {
  /** Cards in clockwise spot order. */
  cards: Card[];
  /** Indexes into cards of the matching pair. */
  pair: [number, number];
  flashMs: number;
}

/**
 * `count` cards on random spots; two share a symbol and the rest are all different. The pair is never on
 * neighbouring spots, so finding it takes a look at more than one side.
 */
export function createTrial(count: number, flashMs: number, rng: Rng = Math.random): Trial {
  let spots: number[];
  let pairSpots: [number, number];
  for (;;) {
    spots = pickUnique(SPOT_XY.map((_, i) => i), count, rng).sort((a, b) => a - b);
    const [a, b] = pickUnique([...Array(count).keys()], 2, rng);
    const gap = Math.abs(spots[a] - spots[b]);
    if (Math.min(gap, SPOT_XY.length - gap) > 1) {
      pairSpots = [spots[a], spots[b]];
      break;
    }
  }
  const symbols = shuffle([...SYMBOLS], rng).slice(0, count - 1);
  const pairSymbol = symbols[0];
  let k = 1;
  const cards = spots.map((spot) => ({ spot, symbol: pairSpots.includes(spot) ? pairSymbol : symbols[k++] }));
  const pair = [cards.findIndex((c) => c.spot === pairSpots[0]), cards.findIndex((c) => c.spot === pairSpots[1])].sort((x, y) => x - y) as [number, number];
  return { cards, pair, flashMs };
}

export function nextFlash(flashMs: number, correct: boolean): number {
  return Math.min(MAX_FLASH_MS, Math.max(MIN_FLASH_MS, Math.round(flashMs * (correct ? FASTER : SLOWER))));
}

export interface Answer {
  n: number;
  flashMs: number;
  picked: [number, number];
  pair: [number, number];
  /** How many of the two picks were in the pair (0–2). */
  hits: number;
  correct: boolean;
}

export function answerTrial(t: Trial, n: number, picked: [number, number]): Answer {
  const hits = picked.filter((p) => t.pair.includes(p)).length;
  return { n, flashMs: t.flashMs, picked, pair: t.pair, hits, correct: hits === 2 };
}

export interface EdgeFlashSummary {
  trials: number;
  correct: number;
  halfRight: number;
  accuracy: number;
  finalMs: number;
  bestMs: number;
  /** Median flash time over the last 8 trials: where the staircase settled. */
  thresholdMs: number;
}

export function summarize(answers: readonly Answer[], finalMs: number): EdgeFlashSummary {
  const right = answers.filter((a) => a.correct);
  return {
    trials: answers.length,
    correct: right.length,
    halfRight: answers.filter((a) => a.hits === 1).length,
    accuracy: answers.length ? Math.round((right.length / answers.length) * 100) : 0,
    finalMs,
    bestMs: right.length ? Math.min(...right.map((a) => a.flashMs)) : 0,
    thresholdMs: Math.round(median(answers.slice(-8).map((a) => a.flashMs))),
  };
}

