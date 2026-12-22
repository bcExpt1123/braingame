import { median, round } from '../../core/trials/stats';
import { shuffle, type Rng } from '../../core/utils/random';
import { NONSENSE, SENSE } from './sentences';
import type { SenseSettings } from './settings';

/** Never more than this many sentences in a row with the same answer. */
export const MAX_RUN = 4;
/** Every block of this many sentences is half sense, half nonsense. */
export const BLOCK = 10;

export interface Sentence {
  text: string;
  sense: boolean;
}

export interface Answer extends Sentence {
  /** Did the player say it makes sense? */
  said: boolean;
  correct: boolean;
  rtMs: number;
}

export interface SenseState {
  /** Every sentence of the chosen length, once each, in playing order. deck[answers.length] is on screen. */
  deck: Sentence[];
  answers: Answer[];
}

export function countWords(text: string): number {
  return text.trim().split(/\s+/).length;
}

/** Length of the run of equal values at the end. */
function trailingRun(kinds: readonly boolean[]): number {
  let n = 0;
  for (let i = kinds.length - 1; i >= 0 && kinds[i] === kinds[kinds.length - 1]; i--) n++;
  return n;
}

/** `pairs` × yes and no in blocks of {@link BLOCK} that are half and half, with runs capped at {@link MAX_RUN}. */
export function balancedOrder(pairs: number, rng: Rng = Math.random): boolean[] {
  const out: boolean[] = [];
  while (out.length < pairs * 2) {
    const half = Math.min(BLOCK / 2, pairs - out.length / 2);
    const block = shuffle([...Array<boolean>(half).fill(true), ...Array<boolean>(half).fill(false)], rng);
    // Keep the block only if no run, also across the seam with the one before, is too long.
    const joined = [...out, ...block];
    if (joined.every((_, i) => trailingRun(joined.slice(Math.max(0, i - MAX_RUN), i + 1)) <= MAX_RUN)) out.push(...block);
  }
  return out;
}

function pool(source: Record<'short' | 'medium' | 'long', readonly string[]>, settings: SenseSettings): readonly string[] {
  return settings.length === 'mixed' ? [...source.short, ...source.medium, ...source.long] : source[settings.length];
}

export function createGame(settings: SenseSettings, rng: Rng = Math.random): SenseState {
  const yes = shuffle(pool(SENSE, settings), rng);
  const no = shuffle(pool(NONSENSE, settings), rng);
  const order = balancedOrder(Math.min(yes.length, no.length), rng);
  let y = 0;
  let n = 0;
  return { deck: order.map((sense) => ({ text: sense ? yes[y++] : no[n++], sense })), answers: [] };
}

/** Has every sentence been answered? */
export function isDone(state: SenseState): boolean {
  return state.answers.length >= state.deck.length;
}

/** Answers the sentence on screen ("does it make sense?"). */
export function answer(state: SenseState, saidSense: boolean, rtMs: number): { state: SenseState; answer: Answer } {
  const current = state.deck[state.answers.length];
  const a: Answer = { ...current, said: saidSense, correct: saidSense === current.sense, rtMs: Math.max(0, Math.round(rtMs)) };
  return { state: { ...state, answers: [...state.answers, a] }, answer: a };
}

export interface SenseSummary {
  answered: number;
  correct: number;
  wrong: number;
  accuracy: number;
  /** Right answers per minute, one decimal. */
  perMinute: number;
  /** Words in the sentences answered right, per minute of the round. */
  wordsPerMinute: number;
  /** Median time of right answers, ms (0 if none). */
  medianRtMs: number;
  bestStreak: number;
}

export function summarize(answers: readonly Answer[], durationSec: number): SenseSummary {
  const right = answers.filter((a) => a.correct);
  let bestStreak = 0;
  let run = 0;
  for (const a of answers) {
    run = a.correct ? run + 1 : 0;
    bestStreak = Math.max(bestStreak, run);
  }
  const perMinute = (count: number, digits: number) => (durationSec > 0 ? round((count * 60) / durationSec, digits) : 0);
  return {
    answered: answers.length,
    correct: right.length,
    wrong: answers.length - right.length,
    accuracy: answers.length ? round((right.length / answers.length) * 100) : 0,
    perMinute: perMinute(right.length, 1),
    // Only right answers count, so tapping without reading does not raise it.
    wordsPerMinute: perMinute(right.reduce((sum, a) => sum + countWords(a.text), 0), 0),
    medianRtMs: Math.round(median(right.map((a) => a.rtMs))),
    bestStreak,
  };
}
