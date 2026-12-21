import { median, round } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { DICTIONARY, WORDS } from '../anagram/words';
import { OTHER_WORDS } from './otherWords';
import { isPronounceable, sameKind } from './phonics';
import { LETTERS_CHANGED, type RealWordSettings } from './settings';

/** Never more than this many real (or made-up) words in a row. */
export const MAX_RUN = 4;

/** Made-up words that still contain or sound like something rude are thrown away. */
const RUDE = /shit|fuc|fuk|phuk|cunt|kunt|cock|dick|tits|piss|slut|whor|nig|fag|rape|porn|anus|arse|wank|twat|spic|nazi/;

/** Is it a word in the game's list or in the wider one? */
export function isListedWord(text: string): boolean {
  return DICTIONARY.has(text) || OTHER_WORDS.has(text);
}

/**
 * Changes `count` different letters of a real word, one at a time, keeping it pronounceable after
 * each change. Returns null when the word has no such change that is not itself a word.
 */
export function makeFake(word: string, count: number, rng: Rng = Math.random): string | null {
  let text = word;
  const changed = new Set<number>();
  for (let step = 1; step <= count; step++) {
    const options: { text: string; at: number }[] = [];
    for (let at = 0; at < text.length; at++) {
      if (changed.has(at)) continue;
      for (const c of sameKind(text[at])) {
        const next = text.slice(0, at) + c + text.slice(at + 1);
        if (c === text[at] || !isPronounceable(next)) continue;
        // Real words are fine on the way ("planet" → "planer" → …) but not at the end.
        if (step === count && (isListedWord(next) || RUDE.test(next))) continue;
        options.push({ text: next, at });
      }
    }
    if (options.length === 0) return null;
    const pick = options[randomInt(options.length, rng)];
    text = pick.text;
    changed.add(pick.at);
  }
  return text;
}

export interface Item {
  text: string;
  real: boolean;
  /** The real word a made-up one was made from. */
  from?: string;
}

export interface Answer extends Item {
  /** Did the player say it was real? */
  said: boolean;
  correct: boolean;
  rtMs: number;
}

export interface RealWordState {
  current: Item;
  answers: Answer[];
  /** Words not used yet this round, shuffled. Each is shown, or turned into a made-up word, once. */
  pool: readonly string[];
}

function wordsFor(settings: RealWordSettings): readonly string[] {
  return settings.length === 'mixed' ? Object.values(WORDS).flat() : WORDS[settings.length];
}

/** Draws the next item: real or made up at even odds, with runs capped at {@link MAX_RUN}. */
function draw(settings: RealWordSettings, answers: readonly Answer[], pool: readonly string[], rng: Rng): { current: Item; pool: readonly string[] } {
  let real = rng() < 0.5;
  const tail = answers.slice(-MAX_RUN);
  if (tail.length === MAX_RUN && tail.every((a) => a.real === real)) real = !real;
  let rest = pool;
  for (;;) {
    // Only after every word of this length has been used (over 250 answers).
    if (rest.length === 0) rest = shuffle(wordsFor(settings), rng);
    const word = rest[0];
    rest = rest.slice(1);
    if (real) return { current: { text: word, real }, pool: rest };
    const text = makeFake(word, LETTERS_CHANGED[settings.closeness], rng);
    if (text && !answers.some((a) => a.text === text)) return { current: { text, real, from: word }, pool: rest };
  }
}

export function createGame(settings: RealWordSettings, rng: Rng = Math.random): RealWordState {
  return { answers: [], ...draw(settings, [], shuffle(wordsFor(settings), rng), rng) };
}

/** Answers the word on screen ("is it real?") and draws the next one. */
export function answer(
  state: RealWordState,
  settings: RealWordSettings,
  saidReal: boolean,
  rtMs: number,
  rng: Rng = Math.random,
): { state: RealWordState; answer: Answer } {
  const a: Answer = { ...state.current, said: saidReal, correct: saidReal === state.current.real, rtMs: Math.max(0, Math.round(rtMs)) };
  const answers = [...state.answers, a];
  return { state: { answers, ...draw(settings, answers, state.pool, rng) }, answer: a };
}

export interface RealWordSummary {
  answered: number;
  correct: number;
  wrong: number;
  accuracy: number;
  /** Right answers per minute, one decimal. */
  perMinute: number;
  /** Median time of right answers to real words, ms (0 if none). */
  medianRealMs: number;
  /** Median time of right answers to made-up words, ms (0 if none). */
  medianFakeMs: number;
  bestStreak: number;
}

export function summarize(answers: readonly Answer[], durationSec: number): RealWordSummary {
  const right = answers.filter((a) => a.correct);
  let bestStreak = 0;
  let run = 0;
  for (const a of answers) {
    run = a.correct ? run + 1 : 0;
    bestStreak = Math.max(bestStreak, run);
  }
  const medianOf = (real: boolean) => Math.round(median(right.filter((a) => a.real === real).map((a) => a.rtMs)));
  return {
    answered: answers.length,
    correct: right.length,
    wrong: answers.length - right.length,
    accuracy: answers.length ? round((right.length / answers.length) * 100) : 0,
    perMinute: durationSec > 0 ? round((right.length * 60) / durationSec, 1) : 0,
    medianRealMs: medianOf(true),
    medianFakeMs: medianOf(false),
    bestStreak,
  };
}
