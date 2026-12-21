import { median, round } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import type { CardBackSettings, Dimension } from './settings';

export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;
export const SUITS = ['spades', 'hearts', 'diamonds', 'clubs'] as const;

export interface Card {
  /** Index into RANKS. */
  rank: number;
  /** Index into SUITS. */
  suit: number;
}

/** How a card relates to the card N before it. */
export type Relation = 'both' | 'suit' | 'rank' | 'none';
/** What the player can say. Suit and rank rounds use match / none; suit & rank rounds use the four relations. */
export type AnswerId = 'match' | 'none' | 'suit' | 'rank' | 'both';

/** Points for a right answer, times N. */
export const POINTS_PER_CORRECT = 10;

/**
 * Share of each relation among the cards to answer. Suit and rank rounds: 40% matches; of the rest,
 * half share the other feature, so a player who only checks "looks similar" gets caught.
 */
export const RELATION_SHARES: Record<Dimension, Record<Relation, number>> = {
  suit: { suit: 0.4, rank: 0.3, both: 0, none: 0.3 },
  rank: { rank: 0.4, suit: 0.3, both: 0, none: 0.3 },
  both: { suit: 0.25, rank: 0.25, both: 0.15, none: 0.35 },
};

export function optionsFor(dimension: Dimension): AnswerId[] {
  return dimension === 'both' ? ['none', 'suit', 'rank', 'both'] : ['none', 'match'];
}

export function relationOf(card: Card, back: Card): Relation {
  const suit = card.suit === back.suit;
  const rank = card.rank === back.rank;
  return suit && rank ? 'both' : suit ? 'suit' : rank ? 'rank' : 'none';
}

/** The right answer for a relation in a round of this dimension. */
export function expectedAnswer(dimension: Dimension, relation: Relation): AnswerId {
  if (dimension === 'both') return relation;
  const same = relation === 'both' || relation === dimension;
  return same ? 'match' : 'none';
}

export const sameCard = (a: Card, b: Card) => a.rank === b.rank && a.suit === b.suit;

/** Exact counts of each relation for `trials` cards: the shares, rounded so they add up. */
export function relationCounts(dimension: Dimension, trials: number): Record<Relation, number> {
  const shares = RELATION_SHARES[dimension];
  const keys = Object.keys(shares) as Relation[];
  const counts = Object.fromEntries(keys.map((k) => [k, Math.floor(shares[k] * trials)])) as Record<Relation, number>;
  // Hand out what rounding down left over, biggest remainders first.
  let left = trials - keys.reduce((s, k) => s + counts[k], 0);
  const byRemainder = keys.filter((k) => shares[k] > 0).sort((a, b) => (shares[b] * trials) % 1 - (shares[a] * trials) % 1);
  for (let i = 0; left > 0; i = (i + 1) % byRemainder.length, left--) counts[byRemainder[i]]++;
  return counts;
}

function other(count: number, not: number, rng: Rng): number {
  const v = randomInt(count - 1, rng);
  return v >= not ? v + 1 : v;
}

/** A card with the given relation to `back`, never the same card as `prev` unless that's the only way. */
export function cardWithRelation(back: Card, relation: Relation, prev: Card | undefined, rng: Rng): Card {
  for (let tries = 0; ; tries++) {
    const card: Card = {
      rank: relation === 'both' || relation === 'rank' ? back.rank : other(RANKS.length, back.rank, rng),
      suit: relation === 'both' || relation === 'suit' ? back.suit : other(SUITS.length, back.suit, rng),
    };
    if (!prev || !sameCard(card, prev) || relation === 'both' || tries > 20) return card;
  }
}

function randomCard(rng: Rng): Card {
  return { rank: randomInt(RANKS.length, rng), suit: randomInt(SUITS.length, rng) };
}

/**
 * Deals N + trials cards. The first N are all different. Each later card has a relation to the card
 * N before it, taken from a shuffled list with exact counts (see RELATION_SHARES).
 */
export function deal(settings: CardBackSettings, rng: Rng = Math.random): { cards: Card[]; relations: Relation[] } {
  const { n, trials, dimension } = settings;
  const cards: Card[] = [];
  while (cards.length < n) {
    const c = randomCard(rng);
    if (!cards.some((x) => sameCard(x, c))) cards.push(c);
  }
  const counts = relationCounts(dimension, trials);
  const relations = shuffle(
    (Object.keys(counts) as Relation[]).flatMap((r) => Array<Relation>(counts[r]).fill(r)),
    rng,
  );
  for (const r of relations) cards.push(cardWithRelation(cards[cards.length - n], r, cards[cards.length - 1], rng));
  return { cards, relations };
}

export interface AnswerRecord {
  relation: Relation;
  expected: AnswerId;
  said: AnswerId;
  correct: boolean;
  rtMs: number;
  points: number;
}

export interface CardBackState {
  n: number;
  dimension: Dimension;
  cards: Card[];
  answers: AnswerRecord[];
}

export function createGame(settings: CardBackSettings, rng: Rng = Math.random): CardBackState {
  const { cards } = deal(settings, rng);
  return { n: settings.n, dimension: settings.dimension, cards, answers: [] };
}

/** Number of cards to answer. */
export const trialCount = (s: CardBackState) => s.cards.length - s.n;
/** Index of the card being answered. */
export const currentIndex = (s: CardBackState) => s.answers.length + s.n;
export const isDone = (s: CardBackState) => s.answers.length >= trialCount(s);

/** Answers the current card. Answers the round doesn't offer, or after the last card, are ignored. */
export function answer(state: CardBackState, said: AnswerId, rtMs: number): { state: CardBackState; record?: AnswerRecord } {
  if (isDone(state) || !optionsFor(state.dimension).includes(said)) return { state };
  const i = currentIndex(state);
  const relation = relationOf(state.cards[i], state.cards[i - state.n]);
  const expected = expectedAnswer(state.dimension, relation);
  const correct = said === expected;
  const record: AnswerRecord = {
    relation,
    expected,
    said,
    correct,
    rtMs: Math.max(0, Math.round(rtMs)),
    points: correct ? POINTS_PER_CORRECT * state.n : 0,
  };
  return { state: { ...state, answers: [...state.answers, record] }, record };
}

export interface CardBackSummary {
  answered: number;
  correct: number;
  wrong: number;
  accuracy: number;
  medianRtMs: number;
  bestStreak: number;
  /** Right / total per answer kind that was expected. */
  byExpected: Partial<Record<AnswerId, { correct: number; total: number }>>;
  /** Wrong answers on cards that shared the feature not asked about (suit and rank rounds only). */
  lureErrors: number;
}

export function summarize(state: CardBackState): CardBackSummary {
  const a = state.answers;
  const right = a.filter((x) => x.correct);
  let best = 0;
  let run = 0;
  for (const x of a) {
    run = x.correct ? run + 1 : 0;
    best = Math.max(best, run);
  }
  const byExpected: CardBackSummary['byExpected'] = {};
  for (const x of a) {
    const e = (byExpected[x.expected] ??= { correct: 0, total: 0 });
    e.total++;
    if (x.correct) e.correct++;
  }
  const lure: Relation | null = state.dimension === 'suit' ? 'rank' : state.dimension === 'rank' ? 'suit' : null;
  return {
    answered: a.length,
    correct: right.length,
    wrong: a.length - right.length,
    accuracy: a.length ? round((right.length / a.length) * 100) : 0,
    medianRtMs: Math.round(median(right.map((x) => x.rtMs))),
    bestStreak: best,
    byExpected,
    lureErrors: lure ? a.filter((x) => x.relation === lure && !x.correct).length : 0,
  };
}

export function cardLabel(c: Card): string {
  return `${RANKS[c.rank]}${SUIT_SYMBOLS[c.suit]}`;
}

export const SUIT_SYMBOLS = ['♠', '♥', '♦', '♣'] as const;

export const ANSWER_LABELS: Record<AnswerId, string> = {
  match: 'Match',
  none: 'No',
  suit: 'Suit',
  rank: 'Rank',
  both: 'Both',
};
