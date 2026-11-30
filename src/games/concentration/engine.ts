import { shuffle, type Rng } from '../../core/utils/random';
import { generateValues } from './contentGenerators';
import { pairCount, type ConcentrationSettings } from './settings';

export type CardState = 'hidden' | 'revealed' | 'matched';

export interface Card {
  id: number;
  /** null = the blank centre cell on odd-sized boards. */
  value: string | null;
  state: CardState;
}

export interface ConcentrationState {
  size: number;
  cards: Card[];
  /** Indices of face-up, unmatched cards (0–2). */
  open: number[];
  /** True while a wrong pair is shown; flips are ignored until resolveMismatch. */
  locked: boolean;
  totalPairs: number;
  /** Pair attempts (every second card). */
  moves: number;
  /** Card clicks that turned a card face up. */
  clicks: number;
  matches: number;
  misses: number;
}

export type FlipOutcome = 'ignored' | 'flipped' | 'match' | 'mismatch';

export function createGame(settings: ConcentrationSettings, rng: Rng = Math.random): ConcentrationState {
  const { size } = settings;
  const totalPairs = pairCount(size);
  const values = generateValues(settings.contentType, totalPairs, rng);
  const deck: (string | null)[] = shuffle([...values, ...values], rng);
  if ((size * size) % 2 === 1) deck.splice(Math.floor((size * size) / 2), 0, null);
  return {
    size,
    cards: deck.map((value, id) => ({ id, value, state: 'hidden' })),
    open: [],
    locked: false,
    totalPairs,
    moves: 0,
    clicks: 0,
    matches: 0,
    misses: 0,
  };
}

export function flip(state: ConcentrationState, index: number): { state: ConcentrationState; outcome: FlipOutcome } {
  const card = state.cards[index];
  if (!card || card.value == null || card.state !== 'hidden' || state.locked || state.open.length >= 2) {
    return { state, outcome: 'ignored' };
  }
  const cards = state.cards.slice();
  cards[index] = { ...card, state: 'revealed' };
  const open = [...state.open, index];
  const clicks = state.clicks + 1;

  if (open.length < 2) {
    return { state: { ...state, cards, open, clicks }, outcome: 'flipped' };
  }

  const [a, b] = open;
  const moves = state.moves + 1;
  if (cards[a].value === cards[b].value) {
    cards[a] = { ...cards[a], state: 'matched' };
    cards[b] = { ...cards[b], state: 'matched' };
    return { state: { ...state, cards, open: [], moves, clicks, matches: state.matches + 1 }, outcome: 'match' };
  }
  return { state: { ...state, cards, open, moves, clicks, misses: state.misses + 1, locked: true }, outcome: 'mismatch' };
}

/** Turns a wrong pair face down again. */
export function resolveMismatch(state: ConcentrationState): ConcentrationState {
  if (!state.locked) return state;
  const cards = state.cards.slice();
  for (const i of state.open) cards[i] = { ...cards[i], state: 'hidden' };
  return { ...state, cards, open: [], locked: false };
}

export function isComplete(state: ConcentrationState): boolean {
  return state.matches === state.totalPairs;
}

export function accuracy(state: ConcentrationState): number {
  return state.moves === 0 ? 0 : Math.round((state.matches / state.moves) * 100);
}
