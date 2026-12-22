import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { DICTIONARY } from '../anagram/words';
import { effectiveMin, type WordStartsSettings } from './settings';
import { PREFIXES, WORDS_FOR } from './wordList';

export function choosePrefix(settings: Pick<WordStartsSettings, 'prefixLength'>, rng: Rng = Math.random, avoid?: string): string {
  const list = PREFIXES[settings.prefixLength].filter((p) => p !== avoid);
  return list[randomInt(list.length, rng)];
}

/** Letters only, lowercase. */
export function clean(text: string): string {
  return text.toLowerCase().replace(/[^a-z]/g, '');
}

export type Verdict = 'ok' | 'repeat' | 'short' | 'unknown' | 'empty';

export interface Check {
  verdict: Verdict;
  /** The whole word, prefix included. */
  word: string;
}

/**
 * Checks what was typed after the prefix. Typing the prefix again at the start is fine too
 * ("pre" + "press" or "pre" + "ss" both give "press").
 */
export function checkWord(prefix: string, typed: string, found: ReadonlySet<string>, settings: Pick<WordStartsSettings, 'prefixLength' | 'minLength'>): Check {
  const t = clean(typed);
  if (!t) return { verdict: 'empty', word: prefix };
  const words = WORDS_FOR[prefix];
  const candidates = [prefix + t];
  if (t.startsWith(prefix)) candidates.unshift(t);
  const word = candidates.find((w) => words?.has(w)) ?? candidates[candidates.length - 1];
  if (found.has(word)) return { verdict: 'repeat', word };
  if (word.length < effectiveMin(settings)) return { verdict: 'short', word };
  if (!words?.has(word)) return { verdict: 'unknown', word };
  return { verdict: 'ok', word };
}

/** Points for a word: 10 per letter beyond two (4 letters → 20, 7 → 50). */
export function wordPoints(word: string): number {
  return 10 * Math.max(1, word.length - 2);
}

/** A few everyday words (from the Anagram Rush list) you could also have found. */
export function suggestions(prefix: string, found: ReadonlySet<string>, settings: Pick<WordStartsSettings, 'prefixLength' | 'minLength'>, count = 8, rng: Rng = Math.random): string[] {
  const min = effectiveMin(settings);
  const pool = [...DICTIONARY].filter((w) => w.startsWith(prefix) && w.length >= min && !found.has(w));
  return shuffle(pool, rng).slice(0, count).sort();
}

/** How many accepted words there are for a prefix at this minimum length. */
export function wordCount(prefix: string, settings: Pick<WordStartsSettings, 'prefixLength' | 'minLength'>): number {
  const min = effectiveMin(settings);
  return [...(WORDS_FOR[prefix] ?? [])].filter((w) => w.length >= min).length;
}

export interface WordStartsSummary {
  words: number;
  points: number;
  longest: string;
  /** Mean letters per word, one decimal. */
  meanLength: number;
  repeats: number;
  rejected: number;
}

export function summarize(found: readonly string[], repeats: number, rejected: number): WordStartsSummary {
  const longest = found.reduce((a, w) => (w.length > a.length ? w : a), '');
  return {
    words: found.length,
    points: found.reduce((s, w) => s + wordPoints(w), 0),
    longest,
    meanLength: found.length ? Math.round((found.reduce((s, w) => s + w.length, 0) / found.length) * 10) / 10 : 0,
    repeats,
    rejected,
  };
}
