import { median } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { FEATURES } from '../facerecall/engine';
import { ROUNDS, setOf, type FeelingMatchSettings } from './settings';

export const EXPRESSIONS = ['happy', 'sad', 'angry', 'surprised', 'scared', 'disgusted', 'calm', 'smug', 'sleepy', 'worried'] as const;
export type Expression = (typeof EXPRESSIONS)[number];

/** Expressions that are easy to mix up. When the set has one, it is always among the choices. */
export const LOOKALIKES: Record<Expression, readonly Expression[]> = {
  happy: ['smug'],
  sad: ['worried'],
  angry: ['disgusted'],
  surprised: ['scared'],
  scared: ['surprised', 'worried'],
  disgusted: ['angry'],
  calm: ['sleepy', 'smug'],
  smug: ['calm', 'happy'],
  sleepy: ['calm'],
  worried: ['sad', 'scared'],
};

/** Who a face is. Nothing here changes with the expression, so it is never a clue. */
export interface Person {
  shape: number;
  skin: number;
  hair: number;
  hairColor: number;
  nose: number;
}

export interface Choice {
  person: Person;
  expression: Expression;
}

export interface Round {
  target: Choice;
  /** All different people, none of them the target; each with a different expression. */
  choices: Choice[];
  /** Index of the choice with the target's expression. */
  answer: number;
}

export interface Pick {
  round: number;
  picked: number;
  answer: number;
  expected: Expression;
  said: Expression;
  correct: boolean;
  rtMs: number;
  /** Speed bonus points (0 for a wrong pick). */
  bonus: number;
}

export interface FeelingMatchState {
  rounds: Round[];
  picks: Pick[];
}

/** An instant pick earns this much extra, falling evenly to 0 at BONUS_MS. */
export const MAX_BONUS = 25;
export const BONUS_MS = 4000;

export const speedBonus = (rtMs: number) => Math.round(MAX_BONUS * Math.max(0, 1 - Math.max(0, rtMs) / BONUS_MS));

/** `count` people who all differ in hair style or skin (and usually in both). */
export function makePeople(count: number, rng: Rng = Math.random): Person[] {
  const hair = shuffle(Array.from({ length: FEATURES.hair }, (_, i) => i), rng);
  const skin = shuffle(Array.from({ length: FEATURES.skin }, (_, i) => i), rng);
  return Array.from({ length: count }, (_, i) => ({
    hair: hair[i % hair.length],
    skin: skin[(i + Math.floor(i / hair.length)) % skin.length],
    shape: randomInt(FEATURES.shape, rng),
    hairColor: randomInt(FEATURES.hairColor, rng),
    nose: randomInt(FEATURES.nose, rng),
  }));
}

export function buildRound(expression: Expression, settings: FeelingMatchSettings, rng: Rng = Math.random): Round {
  const pool = shuffle(setOf(settings.set).expressions.filter((e: Expression) => e !== expression), rng) as Expression[];
  const lure = pool.find((e) => LOOKALIKES[expression].includes(e));
  const others = (lure ? [lure, ...pool.filter((e) => e !== lure)] : pool).slice(0, settings.choices - 1);
  const shown = shuffle([expression, ...others], rng);
  const [first, ...people] = makePeople(shown.length + 1, rng);
  return {
    target: { person: first, expression },
    choices: shown.map((e, i) => ({ person: people[i], expression: e })),
    answer: shown.indexOf(expression),
  };
}

/** Expressions come up in shuffled blocks, so each is met about equally often. */
export function createGame(settings: FeelingMatchSettings, rng: Rng = Math.random): FeelingMatchState {
  const order: Expression[] = [];
  while (order.length < ROUNDS) order.push(...shuffle<Expression>(setOf(settings.set).expressions, rng));
  return { rounds: order.slice(0, ROUNDS).map((e) => buildRound(e, settings, rng)), picks: [] };
}

export const currentRound = (state: FeelingMatchState): Round | undefined => state.rounds[state.picks.length];
export const isOver = (state: FeelingMatchState) => state.picks.length >= state.rounds.length;

export function pick(state: FeelingMatchState, index: number, rtMs: number): { state: FeelingMatchState; pick?: Pick } {
  const round = currentRound(state);
  const choice = round?.choices[index];
  if (!round || !choice) return { state };
  const correct = index === round.answer;
  const rt = Math.max(0, Math.round(rtMs));
  const p: Pick = {
    round: state.picks.length + 1,
    picked: index,
    answer: round.answer,
    expected: round.target.expression,
    said: choice.expression,
    correct,
    rtMs: rt,
    bonus: correct ? speedBonus(rt) : 0,
  };
  return { state: { ...state, picks: [...state.picks, p] }, pick: p };
}

export interface ExpressionResult {
  expression: Expression;
  correct: number;
  total: number;
}

export interface FeelingMatchSummary {
  rounds: number;
  correct: number;
  accuracy: number;
  medianRtMs: number;
  bestStreak: number;
  bonus: number;
  /** Results for each expression met. */
  byExpression: ExpressionResult[];
  /** The most common mix-up, e.g. "scared → surprised", or null without mistakes. */
  mixUp: string | null;
}

export function summarize(picks: readonly Pick[]): FeelingMatchSummary {
  let streak = 0;
  let bestStreak = 0;
  const mixUps = new Map<string, number>();
  for (const p of picks) {
    streak = p.correct ? streak + 1 : 0;
    bestStreak = Math.max(bestStreak, streak);
    if (!p.correct) {
      const key = `${p.expected} → ${p.said}`;
      mixUps.set(key, (mixUps.get(key) ?? 0) + 1);
    }
  }
  const right = picks.filter((p) => p.correct);
  return {
    rounds: picks.length,
    correct: right.length,
    accuracy: picks.length ? Math.round((right.length / picks.length) * 100) : 0,
    medianRtMs: Math.round(median(right.map((p) => p.rtMs))),
    bestStreak,
    bonus: right.reduce((n, p) => n + p.bonus, 0),
    byExpression: EXPRESSIONS.map((expression) => {
      const of = picks.filter((p) => p.expected === expression);
      return { expression, correct: of.filter((p) => p.correct).length, total: of.length };
    }).filter((r) => r.total > 0),
    mixUp: [...mixUps].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
  };
}
