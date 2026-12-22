import { pickUnique, shuffle, type Rng } from '../../core/utils/random';
import { pairCount, type SoundPairsSettings } from './settings';
import { SYLLABLE_SOUNDS, TONE_SOUNDS, type Sound } from './sounds';

export const PAIR_POINTS = 50;
export const UNDER_PAR_POINTS = 10;

export interface SoundPairsState {
  /** Pair index (into sounds) for each card, in grid order. */
  cards: number[];
  sounds: Sound[];
  /** Face-up cards not yet matched (at most two). */
  up: number[];
  matched: boolean[];
  flips: number;
  /** Pairs of flips that did not match. */
  misses: number;
  /** Cards that have been heard at least once, to count avoidable misses. */
  heard: boolean[];
  /** Misses where the matching card had already been heard. */
  forgotten: number;
}

/** Par flips: two per pair for the lucky first look, plus two more per pair to hear the rest. */
export const parFlips = (pairs: number) => pairs * 4;

export function createGame(settings: SoundPairsSettings, rng: Rng = Math.random): SoundPairsState {
  const pairs = pairCount(settings.grid);
  const sounds = pickUnique<Sound>(settings.sounds === 'tones' ? TONE_SOUNDS : SYLLABLE_SOUNDS, pairs, rng);
  const cards = shuffle(
    Array.from({ length: pairs * 2 }, (_, i) => i % pairs),
    rng,
  );
  return { cards, sounds, up: [], matched: cards.map(() => false), flips: 0, misses: 0, heard: cards.map(() => false), forgotten: 0 };
}

export type FlipResult = 'ignored' | 'replay' | 'first' | 'match' | 'miss';

/**
 * Turns card i. Tapping a face-up card plays it again without counting a flip.
 * With two unmatched cards already up, nothing happens until they are turned back (hide).
 */
export function flip(s: SoundPairsState, i: number): { state: SoundPairsState; result: FlipResult } {
  if (i < 0 || i >= s.cards.length || s.matched[i]) return { state: s, result: 'ignored' };
  if (s.up.includes(i)) return { state: s, result: 'replay' };
  if (s.up.length >= 2) return { state: s, result: 'ignored' };
  const heard = [...s.heard];
  const wasHeard = s.heard.map((h, k) => h && k !== i);
  heard[i] = true;
  const up = [...s.up, i];
  const base = { ...s, up, heard, flips: s.flips + 1 };
  if (up.length === 1) return { state: base, result: 'first' };
  const [a, b] = up;
  if (s.cards[a] === s.cards[b]) {
    const matched = [...s.matched];
    matched[a] = matched[b] = true;
    return { state: { ...base, up: [], matched }, result: 'match' };
  }
  // A miss is "forgotten" when the first card's partner had already been heard somewhere.
  const partner = s.cards.findIndex((c, k) => k !== a && c === s.cards[a]);
  const forgotten = partner !== b && wasHeard[partner] ? 1 : 0;
  return { state: { ...base, misses: s.misses + 1, forgotten: s.forgotten + forgotten }, result: 'miss' };
}

/** Turns the two unmatched cards back down after a miss. */
export function hide(s: SoundPairsState): SoundPairsState {
  return s.up.length === 2 ? { ...s, up: [] } : s;
}

export const pairsFound = (s: SoundPairsState) => s.matched.filter(Boolean).length / 2;
export const isDone = (s: SoundPairsState) => s.matched.every(Boolean);

export interface SoundPairsSummary {
  pairs: number;
  flips: number;
  par: number;
  misses: number;
  forgotten: number;
}

export function summarize(s: SoundPairsState): SoundPairsSummary {
  return { pairs: pairsFound(s), flips: s.flips, par: parFlips(s.sounds.length), misses: s.misses, forgotten: s.forgotten };
}
