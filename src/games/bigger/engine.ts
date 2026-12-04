import { median, round } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import type { BiggerSettings, NumberRange, OpSet } from './settings';

export type Op = 'add' | 'sub' | 'mul' | 'div';
export const OP_SYMBOL: Record<Op, string> = { add: '+', sub: '−', mul: '×', div: '÷' };
const OPS_IN: Record<OpSet, readonly Op[]> = { addsub: ['add', 'sub'], muldiv: ['mul', 'div'], all: ['add', 'sub', 'mul', 'div'] };

/** Operands for + − and factors for × ÷ at each range. */
export const RANGE_LIMITS: Record<NumberRange, { add: [number, number]; mul: [number, number] }> = {
  small: { add: [1, 20], mul: [2, 9] },
  medium: { add: [10, 99], mul: [2, 12] },
  large: { add: [50, 499], mul: [3, 25] },
};

/** Share of pairs that are equal when Equal is on. */
export const EQUAL_SHARE = 0.2;
/** A streak bonus is earned every time the streak reaches a multiple of this. */
export const STREAK_STEP = 5;

/** `a op b`, whole numbers only, never negative. */
export interface Expr {
  op: Op;
  a: number;
  b: number;
  value: number;
}

export type Choice = 'left' | 'right' | 'equal';

export interface Pair {
  left: Expr;
  right: Expr;
  answer: Choice;
}

export interface Answer {
  /** e.g. "7 × 8 vs 9 × 6" */
  text: string;
  expected: Choice;
  given: Choice;
  correct: boolean;
  rtMs: number;
  /** "56 > 54" */
  values: string;
}

export interface BiggerState {
  ops: OpSet;
  range: NumberRange;
  allowEqual: boolean;
  pair: Pair;
  answers: Answer[];
}

const between = (min: number, max: number, rng: Rng) => min + randomInt(max - min + 1, rng);

export function exprText(e: Expr): string {
  return `${e.a} ${OP_SYMBOL[e.op]} ${e.b}`;
}

export function pairText(p: Pair): string {
  return `${exprText(p.left)} vs ${exprText(p.right)}`;
}

export function valuesText(p: Pair): string {
  const sign = p.left.value > p.right.value ? '>' : p.left.value < p.right.value ? '<' : '=';
  return `${p.left.value} ${sign} ${p.right.value}`;
}

/** One random expression of the given operation; − and ÷ are + and × read backwards, so answers are whole. */
export function makeExpr(op: Op, range: NumberRange, rng: Rng = Math.random): Expr {
  const lim = RANGE_LIMITS[range];
  if (op === 'add' || op === 'sub') {
    const x = between(lim.add[0], lim.add[1], rng);
    const y = between(lim.add[0], lim.add[1], rng);
    return op === 'add' ? { op, a: x, b: y, value: x + y } : { op, a: x + y, b: x, value: y };
  }
  const x = between(lim.mul[0], lim.mul[1], rng);
  const y = between(lim.mul[0], lim.mul[1], rng);
  return op === 'mul' ? { op, a: x, b: y, value: x * y } : { op, a: x * y, b: x, value: y };
}

/**
 * An expression of the given operation worth exactly `value`, with operands from the same range as
 * {@link makeExpr} (so an equal pair never looks out of place), or null if that operation can't make it.
 */
export function makeExprFor(op: Op, value: number, range: NumberRange, rng: Rng = Math.random): Expr | null {
  const [lo, hi] = op === 'add' || op === 'sub' ? RANGE_LIMITS[range].add : RANGE_LIMITS[range].mul;
  switch (op) {
    case 'add': {
      // a + b with both in range.
      const min = Math.max(lo, value - hi);
      const max = Math.min(hi, value - lo);
      if (min > max) return null;
      const a = between(min, max, rng);
      return { op, a, b: value - a, value };
    }
    case 'sub': {
      // (value + b) − b, where value and b are both in range, like makeExpr.
      if (value < lo || value > hi) return null;
      const b = between(lo, hi, rng);
      return { op, a: value + b, b, value };
    }
    case 'mul': {
      const factors: number[] = [];
      for (let d = lo; d <= hi; d++) if (value % d === 0 && value / d >= lo && value / d <= hi) factors.push(d);
      if (factors.length === 0) return null;
      const a = factors[randomInt(factors.length, rng)];
      return { op, a, b: value / a, value };
    }
    case 'div': {
      if (value < lo || value > hi) return null;
      const b = between(lo, hi, rng);
      return { op, a: value * b, b, value };
    }
  }
}

/** Same sum or product written the other way round counts as the same expression. */
function sameExpr(x: Expr, y: Expr): boolean {
  if (x.op !== y.op) return false;
  if (x.a === y.a && x.b === y.b) return true;
  return (x.op === 'add' || x.op === 'mul') && x.a === y.b && x.b === y.a;
}

/** How far apart two values may be to count as a close pair: 20% of the larger, at least 2. */
export function closeness(a: number, b: number): number {
  return Math.max(2, Math.ceil(Math.max(a, b) * 0.2));
}

/**
 * A pair to compare. With Equal on, {@link EQUAL_SHARE} of pairs are equal, written in a different
 * form. Otherwise the two values differ but are within {@link closeness} of each other, so the
 * answer has to be worked out.
 */
export function makePair(settings: Pick<BiggerSettings, 'ops' | 'range' | 'allowEqual'>, rng: Rng = Math.random): Pair {
  const ops = OPS_IN[settings.ops];
  const pick = () => ops[randomInt(ops.length, rng)];
  let left = makeExpr(pick(), settings.range, rng);
  let right: Expr | null = null;
  if (settings.allowEqual && rng() < EQUAL_SHARE) {
    // Not every value can be written another way (7 × 8 with small numbers): draw a new left side until one can.
    for (let tries = 0; tries < 50 && !right; tries++) {
      if (tries > 0) left = makeExpr(pick(), settings.range, rng);
      for (const op of shuffle(ops, rng)) {
        const e = makeExprFor(op, left.value, settings.range, rng);
        if (e && !sameExpr(e, left)) {
          right = e;
          break;
        }
      }
    }
  }
  if (!right) {
    // Look for a close right side. Mixed operations can't always land close to the left value
    // (÷ gives small values, + large ones), so then draw a new left side and try again.
    let best: Expr | null = null;
    for (let tries = 0; tries < 2000; tries++) {
      if (tries > 0 && tries % 40 === 0) {
        left = makeExpr(pick(), settings.range, rng);
        best = null;
      }
      const e = makeExpr(pick(), settings.range, rng);
      if (e.value === left.value) continue;
      // Take the close one itself: closeness depends on the larger value, so it need not be the nearest seen.
      if (Math.abs(e.value - left.value) <= closeness(e.value, left.value)) {
        best = e;
        break;
      }
      if (!best || Math.abs(e.value - left.value) < Math.abs(best.value - left.value)) best = e;
    }
    // A close pair turns up within the first few left sides for every setting; the fallback is only a guard.
    right = best ?? { op: 'add', a: left.value, b: 1, value: left.value + 1 };
  }
  // Put the pair in random order so the first-made side is not always on the left.
  const [l, r] = rng() < 0.5 ? [left, right] : [right, left];
  return { left: l, right: r, answer: l.value > r.value ? 'left' : l.value < r.value ? 'right' : 'equal' };
}

export function createGame(settings: BiggerSettings, rng: Rng = Math.random): BiggerState {
  return { ops: settings.ops, range: settings.range, allowEqual: settings.allowEqual, pair: makePair(settings, rng), answers: [] };
}

/** Right answers in a row at the end of the list. */
export function currentStreak(answers: readonly Answer[]): number {
  let n = 0;
  for (let i = answers.length - 1; i >= 0 && answers[i].correct; i--) n++;
  return n;
}

/** Answers the pair on screen and deals the next one. Equal is ignored when it is off. */
export function answer(state: BiggerState, given: Choice, rtMs: number, rng: Rng = Math.random): { state: BiggerState; answer?: Answer } {
  if (given === 'equal' && !state.allowEqual) return { state };
  const p = state.pair;
  const a: Answer = {
    text: pairText(p),
    expected: p.answer,
    given,
    correct: given === p.answer,
    rtMs: Math.max(0, Math.round(rtMs)),
    values: valuesText(p),
  };
  return { state: { ...state, pair: makePair(state, rng), answers: [...state.answers, a] }, answer: a };
}

export interface BiggerSummary {
  answered: number;
  correct: number;
  wrong: number;
  accuracy: number;
  /** Right answers per minute, one decimal. */
  perMinute: number;
  /** Median time of right answers, ms (0 if none). */
  medianRtMs: number;
  bestStreak: number;
  /** Times a streak reached 5, 10, 15 … in a row. */
  streakBonuses: number;
}

export function summarize(answers: readonly Answer[], durationSec: number): BiggerSummary {
  const right = answers.filter((a) => a.correct);
  let best = 0;
  let run = 0;
  let bonuses = 0;
  for (const a of answers) {
    run = a.correct ? run + 1 : 0;
    if (run > 0 && run % STREAK_STEP === 0) bonuses++;
    best = Math.max(best, run);
  }
  return {
    answered: answers.length,
    correct: right.length,
    wrong: answers.length - right.length,
    accuracy: answers.length ? round((right.length / answers.length) * 100) : 0,
    perMinute: durationSec > 0 ? round((right.length * 60) / durationSec, 1) : 0,
    medianRtMs: Math.round(median(right.map((a) => a.rtMs))),
    bestStreak: best,
    streakBonuses: bonuses,
  };
}
