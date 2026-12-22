import { median } from '../../core/trials/stats';
import { shuffle, type Rng } from '../../core/utils/random';
import { LEVELS, type Level, type PairSet, type SoundAlikeSettings } from './settings';

export interface SyllablePair {
  a: string;
  b: string;
  level: Level;
}

/**
 * Pairs by how much their first sounds share. Easy: made in quite different ways. Medium: the same mouth
 * shape, with or without voice. Hard: the same kind of sound made at another spot in the mouth, the
 * difference that is easiest to mishear.
 */
export const PAIRS: readonly SyllablePair[] = [
  { a: 'ba', b: 'la', level: 'easy' },
  { a: 'da', b: 'sa', level: 'easy' },
  { a: 'ma', b: 'ka', level: 'easy' },
  { a: 'ba', b: 'pa', level: 'medium' },
  { a: 'da', b: 'ta', level: 'medium' },
  { a: 'ga', b: 'ka', level: 'medium' },
  { a: 'ba', b: 'da', level: 'hard' },
  { a: 'pa', b: 'ta', level: 'hard' },
  { a: 'ma', b: 'na', level: 'hard' },
  { a: 'fa', b: 'sa', level: 'hard' },
];

/** What the voice is given: with an "h" it says one open syllable instead of spelling out two letters. */
export const spokenText = (syllable: string) => `${syllable}h`;

export type Side = 'a' | 'b';

export interface Trial {
  pair: SyllablePair;
  /** Which of the two is spoken. */
  side: Side;
}

export interface Answer {
  trial: number;
  level: Level;
  /** "ba/da" */
  pair: string;
  heard: string;
  said: string;
  correct: boolean;
  rtMs: number;
}

export interface SoundAlikeState {
  trials: Trial[];
  answers: Answer[];
}

export function pairsFor(set: PairSet): readonly SyllablePair[] {
  return set === 'mixed' ? PAIRS : PAIRS.filter((p) => p.level === set);
}

export const pairName = (p: SyllablePair) => `${p.a}/${p.b}`;

/** Shuffled blocks in which every pair comes up once with each of its syllables, so neither button is a better guess. */
export function buildTrials(set: PairSet, count: number, rng: Rng = Math.random): Trial[] {
  const block = pairsFor(set).flatMap((pair): Trial[] => [
    { pair, side: 'a' },
    { pair, side: 'b' },
  ]);
  const out: Trial[] = [];
  while (out.length < count) out.push(...shuffle(block, rng));
  return out.slice(0, count);
}

export function createGame(settings: SoundAlikeSettings, rng: Rng = Math.random): SoundAlikeState {
  return { trials: buildTrials(settings.pairs, settings.trials, rng), answers: [] };
}

export const currentTrial = (state: SoundAlikeState): Trial | undefined => state.trials[state.answers.length];
export const isOver = (state: SoundAlikeState) => state.answers.length >= state.trials.length;

export function answer(state: SoundAlikeState, side: Side, rtMs: number): { state: SoundAlikeState; answer?: Answer } {
  const t = currentTrial(state);
  if (!t) return { state };
  const a: Answer = {
    trial: state.answers.length + 1,
    level: t.pair.level,
    pair: pairName(t.pair),
    heard: t.pair[t.side],
    said: t.pair[side],
    correct: side === t.side,
    rtMs: Math.max(0, Math.round(rtMs)),
  };
  return { state: { ...state, answers: [...state.answers, a] }, answer: a };
}

export interface PairResult {
  pair: string;
  level: Level;
  correct: number;
  total: number;
}

export interface SoundAlikeSummary {
  answered: number;
  correct: number;
  accuracy: number;
  medianRtMs: number;
  bestStreak: number;
  /** Right answers at each level, for the score. */
  right: Record<Level, number>;
  /** Results for each pair met, easy ones first. */
  byPair: PairResult[];
  /** The pair with the most mistakes (the one with the lower share right on a tie), or null when there were none. */
  hardest: PairResult | null;
}

export function summarize(answers: readonly Answer[]): SoundAlikeSummary {
  const right = Object.fromEntries(LEVELS.map((l) => [l.id, 0])) as Record<Level, number>;
  let streak = 0;
  let bestStreak = 0;
  for (const a of answers) {
    if (a.correct) right[a.level] += 1;
    streak = a.correct ? streak + 1 : 0;
    bestStreak = Math.max(bestStreak, streak);
  }
  const byPair = PAIRS.map((p): PairResult => {
    const of = answers.filter((a) => a.pair === pairName(p));
    return { pair: pairName(p), level: p.level, correct: of.filter((a) => a.correct).length, total: of.length };
  }).filter((p) => p.total > 0);
  const missed = byPair
    .filter((p) => p.correct < p.total)
    .sort((x, y) => y.total - y.correct - (x.total - x.correct) || x.correct / x.total - y.correct / y.total);
  const correct = right.easy + right.medium + right.hard;
  return {
    answered: answers.length,
    correct,
    accuracy: answers.length ? Math.round((correct / answers.length) * 100) : 0,
    medianRtMs: Math.round(median(answers.filter((a) => a.correct).map((a) => a.rtMs))),
    bestStreak,
    right,
    byPair,
    hardest: missed[0] ?? null,
  };
}
