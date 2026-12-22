import { median, round } from '../../core/trials/stats';
import { shuffle, type Rng } from '../../core/utils/random';
import type { SynonymSettings } from './settings';
import { WORDS, type Entry } from './words';

/*
 * A target word and a few options: one true synonym, and traps picked from its opposite, a
 * look-alike and related words. Pick the synonym.
 */

export const POINTS_CORRECT = 50;
export const MAX_SPEED_BONUS = 50;
export const WRONG_PENALTY = 20;

export type Trap = 'antonym' | 'lookalike' | 'related';
const TRAP_KINDS: Trap[] = ['antonym', 'lookalike', 'related', 'related'];

export interface Question {
  word: string;
  options: string[];
  /** What each option is: the synonym or a kind of trap. */
  kinds: ('synonym' | Trap)[];
  answer: number;
}

export interface QuestionRecord {
  word: string;
  synonym: string;
  given: string | null;
  /** The kind of trap picked, for a wrong answer. */
  trap: Trap | null;
  correct: boolean;
  rtMs: number;
  speedBonus: number;
}

export interface SynonymState {
  limitMs: number;
  questions: Question[];
  records: QuestionRecord[];
}

/** The synonym and `optionCount − 1` traps from the entry, shuffled. */
export function makeQuestion(entry: Entry, optionCount: number, rng: Rng = Math.random): Question {
  const [word, synonym, ...traps] = entry;
  const chosen = shuffle(
    traps.map((t, i) => ({ text: t, kind: TRAP_KINDS[i] })),
    rng,
  ).slice(0, optionCount - 1);
  const all = shuffle([{ text: synonym, kind: 'synonym' as const }, ...chosen], rng);
  return { word, options: all.map((o) => o.text), kinds: all.map((o) => o.kind), answer: all.findIndex((o) => o.kind === 'synonym') };
}

export function createGame(settings: SynonymSettings, rng: Rng = Math.random): SynonymState {
  const deck = shuffle(WORDS, rng).slice(0, settings.questions);
  return { limitMs: settings.questionSec * 1000, questions: deck.map((e) => makeQuestion(e, settings.options, rng)), records: [] };
}

export const currentQuestion = (s: SynonymState): Question | undefined => s.questions[s.records.length];
export const isDone = (s: SynonymState) => s.records.length >= s.questions.length;

export function speedBonus(rtMs: number, limitMs: number): number {
  return Math.round(MAX_SPEED_BONUS * Math.max(0, Math.min(1, 1 - rtMs / limitMs)));
}

export function answer(state: SynonymState, given: number | null, rtMs: number): { state: SynonymState; record: QuestionRecord } | null {
  const q = currentQuestion(state);
  if (!q) return null;
  if (given != null && (!Number.isInteger(given) || given < 0 || given >= q.options.length)) return null;
  const rt = Math.max(0, Math.round(rtMs));
  const correct = given === q.answer;
  const kind = given == null ? null : q.kinds[given];
  const record: QuestionRecord = {
    word: q.word,
    synonym: q.options[q.answer],
    given: given == null ? null : q.options[given],
    trap: kind && kind !== 'synonym' ? kind : null,
    correct,
    rtMs: rt,
    speedBonus: correct ? speedBonus(rt, state.limitMs) : 0,
  };
  return { state: { ...state, records: [...state.records, record] }, record };
}

export interface SynonymSummary {
  answered: number;
  correct: number;
  wrong: number;
  timeouts: number;
  accuracy: number;
  speedBonus: number;
  medianRtMs: number;
  /** Wrong answers by kind of trap. */
  traps: Record<Trap, number>;
}

export function summarize(state: SynonymState): SynonymSummary {
  const r = state.records;
  const right = r.filter((x) => x.correct);
  const traps: Record<Trap, number> = { antonym: 0, lookalike: 0, related: 0 };
  for (const x of r) if (x.trap) traps[x.trap]++;
  return {
    answered: r.length,
    correct: right.length,
    wrong: r.filter((x) => !x.correct && x.given != null).length,
    timeouts: r.filter((x) => x.given == null).length,
    accuracy: r.length ? round((right.length / r.length) * 100) : 0,
    speedBonus: right.reduce((a, x) => a + x.speedBonus, 0),
    medianRtMs: Math.round(median(right.map((x) => x.rtMs))),
    traps,
  };
}

export const TRAP_LABEL: Record<Trap, string> = { antonym: 'the opposite', lookalike: 'a look-alike', related: 'a related word' };
