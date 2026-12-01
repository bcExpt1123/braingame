import { mean, round } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import { MAX_LEVEL, type MathMode, type QuickMathSettings } from './settings';

export type Op = 'add' | 'sub' | 'mul' | 'div';
export const OPS: readonly Op[] = ['add', 'sub', 'mul', 'div'];
export const OP_SYMBOL: Record<Op, string> = { add: '+', sub: '−', mul: '×', div: '÷' };

/** The level goes up by one after this many correct answers. */
export const CORRECT_PER_LEVEL = 4;
/** A streak bonus is earned every time the streak reaches a multiple of this. */
export const STREAK_STEP = 5;

/** Largest operand for + and − at each level (index 0 = level 1). */
const ADD_MAX = [9, 15, 20, 30, 50, 75, 100, 150, 250, 500];
/** Largest factor for × and ÷ at each level. */
const MUL_MAX = [5, 6, 9, 10, 12, 12, 15, 15, 20, 25];

/** `a op b = c`; `hidden` is the part the player has to type. */
export interface Problem {
  op: Op;
  a: number;
  b: number;
  c: number;
  hidden: 'a' | 'b' | 'c';
}

export interface Answer {
  /** e.g. "7 × ? = 42" */
  text: string;
  expected: number;
  given: number;
  correct: boolean;
  rtMs: number;
  level: number;
}

export interface QuickMathState {
  mode: MathMode;
  startLevel: number;
  problem: Problem;
  answers: Answer[];
}

export type SubmitOutcome = 'correct' | 'wrong' | 'ignored';

const between = (min: number, max: number, rng: Rng) => min + randomInt(max - min + 1, rng);
const clampLevel = (level: number) => Math.min(MAX_LEVEL, Math.max(1, Math.round(level)));

export function solution(p: Problem): number {
  return p[p.hidden];
}

export function problemText(p: Problem): string {
  const show = (k: 'a' | 'b' | 'c') => (p.hidden === k ? '?' : String(p[k]));
  return `${show('a')} ${OP_SYMBOL[p.op]} ${show('b')} = ${show('c')}`;
}

/** Builds one problem of the given operation; answers are always whole and never negative. */
export function makeProblem(op: Op, level: number, hidden: Problem['hidden'], rng: Rng = Math.random): Problem {
  const l = clampLevel(level);
  if (op === 'add' || op === 'sub') {
    const max = ADD_MAX[l - 1];
    const min = Math.max(1, Math.floor(max / 5));
    const x = between(min, max, rng);
    const y = between(min, max, rng);
    // Subtraction is addition read backwards, so the result is never negative.
    return op === 'add' ? { op, a: x, b: y, c: x + y, hidden } : { op, a: x + y, b: x, c: y, hidden };
  }
  const max = MUL_MAX[l - 1];
  const min = l >= 5 ? 3 : 2;
  const x = between(min, max, rng);
  const y = between(min, max, rng);
  return op === 'mul' ? { op, a: x, b: y, c: x * y, hidden } : { op, a: x * y, b: x, c: y, hidden };
}

/** Next problem for the mode, never the same as the previous one. */
export function nextProblem(mode: MathMode, level: number, prev?: Problem, rng: Rng = Math.random): Problem {
  for (let tries = 0; ; tries++) {
    const op: Op = mode === 'mixed' || mode === 'missing' ? OPS[randomInt(OPS.length, rng)] : mode;
    const hidden: Problem['hidden'] = mode === 'missing' ? (rng() < 0.5 ? 'a' : 'b') : 'c';
    const p = makeProblem(op, level, hidden, rng);
    const same = prev && prev.op === p.op && prev.a === p.a && prev.b === p.b && prev.hidden === p.hidden;
    if (!same || tries > 20) return p;
  }
}

export function levelFor(startLevel: number, correct: number): number {
  return clampLevel(startLevel + Math.floor(correct / CORRECT_PER_LEVEL));
}

export function correctCount(state: QuickMathState): number {
  return state.answers.filter((a) => a.correct).length;
}

export function currentLevel(state: QuickMathState): number {
  return levelFor(state.startLevel, correctCount(state));
}

/** Correct answers in a row at the end of the list. */
export function currentStreak(answers: readonly Answer[]): number {
  let n = 0;
  for (let i = answers.length - 1; i >= 0 && answers[i].correct; i--) n++;
  return n;
}

export function createGame(settings: QuickMathSettings, rng: Rng = Math.random): QuickMathState {
  return {
    mode: settings.mode,
    startLevel: settings.startLevel,
    problem: nextProblem(settings.mode, settings.startLevel, undefined, rng),
    answers: [],
  };
}

/** True when the typed text already equals the answer, so it can be accepted without Enter. */
export function isSolved(state: QuickMathState, entry: string): boolean {
  return entry !== '' && Number(entry) === solution(state.problem);
}

/**
 * Checks an answer to the current problem. Right or wrong, a new problem follows,
 * one level harder after every {@link CORRECT_PER_LEVEL} correct answers.
 */
export function submit(
  state: QuickMathState,
  given: number,
  rtMs: number,
  rng: Rng = Math.random,
): { state: QuickMathState; outcome: SubmitOutcome; answer?: Answer; levelUp?: boolean } {
  if (!Number.isFinite(given)) return { state, outcome: 'ignored' };
  const level = currentLevel(state);
  const expected = solution(state.problem);
  const a: Answer = {
    text: problemText(state.problem),
    expected,
    given,
    correct: given === expected,
    rtMs: Math.max(0, Math.round(rtMs)),
    level,
  };
  const answers = [...state.answers, a];
  const nextLevel = levelFor(state.startLevel, answers.filter((x) => x.correct).length);
  const next: QuickMathState = { ...state, answers, problem: nextProblem(state.mode, nextLevel, state.problem, rng) };
  return { state: next, outcome: a.correct ? 'correct' : 'wrong', answer: a, levelUp: nextLevel > level };
}

export interface QuickMathSummary {
  answered: number;
  correct: number;
  errors: number;
  accuracy: number;
  /** Correct answers per minute, one decimal. */
  perMinute: number;
  /** Mean time per correct answer, ms. */
  meanRtMs: number;
  bestStreak: number;
  /** How many times a streak reached a multiple of {@link STREAK_STEP}. */
  streakBonuses: number;
  /** Sum of the levels of correct answers (each is worth 10 × its level). */
  levelSum: number;
  maxLevel: number;
}

export function summarize(answers: readonly Answer[], durationSec: number): QuickMathSummary {
  const correct = answers.filter((a) => a.correct);
  let streak = 0;
  let bestStreak = 0;
  let streakBonuses = 0;
  for (const a of answers) {
    streak = a.correct ? streak + 1 : 0;
    if (a.correct && streak % STREAK_STEP === 0) streakBonuses++;
    bestStreak = Math.max(bestStreak, streak);
  }
  return {
    answered: answers.length,
    correct: correct.length,
    errors: answers.length - correct.length,
    accuracy: answers.length ? round((correct.length / answers.length) * 100) : 0,
    perMinute: durationSec > 0 ? round((correct.length * 60) / durationSec, 1) : 0,
    meanRtMs: correct.length ? Math.round(mean(correct.map((a) => a.rtMs))) : 0,
    bestStreak,
    streakBonuses,
    levelSum: correct.reduce((s, a) => s + a.level, 0),
    maxLevel: answers.reduce((m, a) => Math.max(m, a.level), 0),
  };
}
