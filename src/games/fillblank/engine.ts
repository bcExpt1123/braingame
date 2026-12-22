import { median, round } from '../../core/trials/stats';
import { shuffle, type Rng } from '../../core/utils/random';
import { SENTENCES, type Level } from './sentences';
import type { FillBlankSettings } from './settings';

/*
 * A sentence with one word missing and four words to choose from. Every choice is the same kind of
 * word and would be grammatical, but only one fits what the sentence means.
 */

export const BLANK = '___';
export const POINTS_CORRECT = 50;
export const MAX_SPEED_BONUS = 50;
const LEVEL_ORDER: Level[] = ['easy', 'medium', 'hard'];

export interface Question {
  level: Level;
  /** The sentence split around the blank. */
  before: string;
  after: string;
  options: string[];
  answer: number;
}

export interface QuestionRecord {
  level: Level;
  sentence: string;
  word: string;
  given: string | null;
  correct: boolean;
  rtMs: number;
  speedBonus: number;
}

export interface FillBlankState {
  limitMs: number;
  questions: Question[];
  records: QuestionRecord[];
}

export function makeQuestion(level: Level, item: readonly [string, string, string, string, string], rng: Rng = Math.random): Question {
  const [sentence, word, ...wrong] = item;
  const [before, after] = sentence.split(BLANK);
  const options = shuffle([word, ...wrong], rng);
  return { level, before, after, options, answer: options.indexOf(word) };
}

/** Questions without repeats; mixed takes the levels in turn (easy, medium, hard, easy …). */
export function createGame(settings: FillBlankSettings, rng: Rng = Math.random): FillBlankState {
  const decks = Object.fromEntries(LEVEL_ORDER.map((l) => [l, shuffle(SENTENCES[l], rng)])) as Record<Level, (typeof SENTENCES)[Level][number][]>;
  const used: Record<Level, number> = { easy: 0, medium: 0, hard: 0 };
  const questions = Array.from({ length: settings.questions }, (_, i) => {
    const level = settings.level === 'mixed' ? LEVEL_ORDER[i % 3] : settings.level;
    const deck = decks[level];
    const item = deck[used[level]++ % deck.length];
    return makeQuestion(level, item, rng);
  });
  return { limitMs: settings.questionSec * 1000, questions, records: [] };
}

export const currentQuestion = (s: FillBlankState): Question | undefined => s.questions[s.records.length];
export const isDone = (s: FillBlankState) => s.records.length >= s.questions.length;
export const fullSentence = (q: Question, word: string) => `${q.before}${word}${q.after}`;

export function speedBonus(rtMs: number, limitMs: number): number {
  return Math.round(MAX_SPEED_BONUS * Math.max(0, Math.min(1, 1 - rtMs / limitMs)));
}

/** Picks option `given` (null when time ran out). */
export function answer(state: FillBlankState, given: number | null, rtMs: number): { state: FillBlankState; record: QuestionRecord } | null {
  const q = currentQuestion(state);
  if (!q) return null;
  if (given != null && (!Number.isInteger(given) || given < 0 || given >= q.options.length)) return null;
  const rt = Math.max(0, Math.round(rtMs));
  const correct = given === q.answer;
  const record: QuestionRecord = {
    level: q.level,
    sentence: fullSentence(q, BLANK),
    word: q.options[q.answer],
    given: given == null ? null : q.options[given],
    correct,
    rtMs: rt,
    speedBonus: correct ? speedBonus(rt, state.limitMs) : 0,
  };
  return { state: { ...state, records: [...state.records, record] }, record };
}

export interface FillBlankSummary {
  answered: number;
  correct: number;
  wrong: number;
  timeouts: number;
  accuracy: number;
  speedBonus: number;
  medianRtMs: number;
}

export function summarize(state: FillBlankState): FillBlankSummary {
  const r = state.records;
  const right = r.filter((x) => x.correct);
  return {
    answered: r.length,
    correct: right.length,
    wrong: r.filter((x) => !x.correct && x.given != null).length,
    timeouts: r.filter((x) => x.given == null).length,
    accuracy: r.length ? round((right.length / r.length) * 100) : 0,
    speedBonus: right.reduce((a, x) => a + x.speedBonus, 0),
    medianRtMs: Math.round(median(right.map((x) => x.rtMs))),
  };
}
