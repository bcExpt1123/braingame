import { describe, expect, it } from 'vitest';
import { answer, closeness, createGame, currentStreak, EQUAL_SHARE, exprText, makeExpr, makeExprFor, makePair, RANGE_LIMITS, summarize, valuesText, type Answer, type Expr, type Op } from './engine';
import { describeSettings, normalizeSettings, type NumberRange } from './settings';

/** Deterministic RNG (mulberry32) so pairs are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const RANGES: NumberRange[] = ['small', 'medium', 'large'];
const OPS: Op[] = ['add', 'sub', 'mul', 'div'];

/** The value an expression really has, worked out from its operands. */
function evaluate(e: Expr): number {
  switch (e.op) {
    case 'add':
      return e.a + e.b;
    case 'sub':
      return e.a - e.b;
    case 'mul':
      return e.a * e.b;
    case 'div':
      return e.a / e.b;
  }
}

/** True when the operands are ones makeExpr could have produced for this range. */
function inRange(e: Expr, range: NumberRange): boolean {
  const lim = RANGE_LIMITS[range];
  const within = (v: number, [lo, hi]: [number, number]) => v >= lo && v <= hi;
  switch (e.op) {
    case 'add':
      return within(e.a, lim.add) && within(e.b, lim.add);
    case 'sub':
      return within(e.b, lim.add) && within(e.value, lim.add);
    case 'mul':
      return within(e.a, lim.mul) && within(e.b, lim.mul);
    case 'div':
      return within(e.b, lim.mul) && within(e.value, lim.mul);
  }
}

describe('expressions', () => {
  it('are whole, never negative, and in range', () => {
    const rng = seeded(1);
    for (const range of RANGES) {
      for (const op of OPS) {
        for (let i = 0; i < 200; i++) {
          const e = makeExpr(op, range, rng);
          expect(evaluate(e)).toBe(e.value);
          expect(Number.isInteger(e.value) && e.value > 0).toBe(true);
          expect(inRange(e, range)).toBe(true);
        }
      }
    }
  });
  it('can be written for a given value with operands in range, or say it cannot', () => {
    const rng = seeded(2);
    expect(makeExprFor('mul', 11, 'small', rng)).toBeNull(); // prime
    expect(makeExprFor('add', 45, 'small', rng)).toBeNull(); // over 20 + 20
    expect(makeExprFor('mul', 13, 'medium', rng)).toBeNull(); // prime
    expect(makeExprFor('div', 40, 'small', rng)).toBeNull(); // quotient over 9
    for (const range of RANGES) {
      for (const op of OPS) {
        for (let i = 0; i < 200; i++) {
          const v = makeExpr(OPS[i % 4], range, rng).value;
          const e = makeExprFor(op, v, range, rng);
          if (!e) continue;
          expect(evaluate(e)).toBe(v);
          expect(inRange(e, range)).toBe(true);
        }
      }
    }
  });
  it('reads as text', () => {
    expect(exprText({ op: 'mul', a: 7, b: 8, value: 56 })).toBe('7 × 8');
    expect(valuesText({ left: { op: 'mul', a: 7, b: 8, value: 56 }, right: { op: 'mul', a: 9, b: 6, value: 54 }, answer: 'left' })).toBe('56 > 54');
  });
});

describe('makePair', () => {
  it('gives the right answer, close values, and about the equal share when Equal is on', () => {
    for (const ops of ['addsub', 'muldiv', 'all'] as const) {
      for (const range of RANGES) {
        const rng = seeded(ops.length + range.length);
        let equal = 0;
        let close = 0;
        const N = 1500;
        for (let i = 0; i < N; i++) {
          const p = makePair({ ops, range, allowEqual: true }, rng);
          expect(p.answer).toBe(p.left.value > p.right.value ? 'left' : p.left.value < p.right.value ? 'right' : 'equal');
          expect(inRange(p.left, range) && inRange(p.right, range)).toBe(true);
          if (p.answer === 'equal') {
            equal++;
            // Not the same expression, nor the same one written the other way round.
            const sorted = (e: Expr) => `${e.op}:${[e.a, e.b].sort((x, y) => x - y).join(',')}`;
            expect(p.left.op === p.right.op && (p.left.op === 'add' || p.left.op === 'mul') ? sorted(p.left) !== sorted(p.right) : exprText(p.left) !== exprText(p.right)).toBe(true);
          } else if (Math.abs(p.left.value - p.right.value) <= closeness(p.left.value, p.right.value)) close++;
        }
        expect(Math.abs(equal / N - EQUAL_SHARE)).toBeLessThan(0.04);
        // Mixed operations can't always land close (÷ gives small values), but most pairs should.
        expect(close / (N - equal)).toBeGreaterThan(0.8);
      }
    }
  });
  it('never makes an equal pair with Equal off, and puts the bigger side left and right alike', () => {
    const rng = seeded(7);
    let left = 0;
    for (let i = 0; i < 1000; i++) {
      const p = makePair({ ops: 'all', range: 'small', allowEqual: false }, rng);
      expect(p.answer).not.toBe('equal');
      if (p.answer === 'left') left++;
    }
    expect(left).toBeGreaterThan(420);
    expect(left).toBeLessThan(580);
  });
});

describe('answer', () => {
  it('checks the answer, deals a new pair and ignores Equal when it is off', () => {
    let s = createGame(normalizeSettings({ allowEqual: false }), seeded(3));
    expect(answer(s, 'equal', 100).answer).toBeUndefined();
    const first = s.pair;
    const r = answer(s, first.answer, 812.3, seeded(4));
    expect(r.answer).toMatchObject({ correct: true, expected: first.answer, rtMs: 812, values: valuesText(first) });
    expect(r.state.pair).not.toBe(first);
    s = r.state;
    const wrong = answer(s, s.pair.answer === 'left' ? 'right' : 'left', 500);
    expect(wrong.answer?.correct).toBe(false);
    expect(currentStreak(wrong.state.answers)).toBe(0);
  });
});

describe('summarize', () => {
  const a = (correct: boolean, rtMs = 1000): Answer => ({ text: '', expected: 'left', given: correct ? 'left' : 'right', correct, rtMs, values: '' });
  it('counts answers, speed and streak bonuses', () => {
    const answers = [...Array.from({ length: 11 }, () => a(true, 900)), a(false), a(true, 1500)];
    expect(summarize(answers, 60)).toEqual({ answered: 13, correct: 12, wrong: 1, accuracy: 92, perMinute: 12, medianRtMs: 900, bestStreak: 11, streakBonuses: 2 });
    expect(summarize([], 45)).toMatchObject({ correct: 0, accuracy: 0, medianRtMs: 0, streakBonuses: 0 });
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ ops: 'pow', range: 'huge', durationSec: 5, allowEqual: 'yes' })).toEqual({ ops: 'all', range: 'medium', durationSec: 60, allowEqual: true });
    expect(normalizeSettings({ ops: 'muldiv', range: 'large', durationSec: '45', allowEqual: false })).toEqual({ ops: 'muldiv', range: 'large', durationSec: 45, allowEqual: false });
    expect(describeSettings(normalizeSettings({}))).toBe('+ − × ÷ · medium · 60 s · Equal on');
  });
});
