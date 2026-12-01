import { describe, expect, it } from 'vitest';
import {
  CORRECT_PER_LEVEL,
  createGame,
  currentLevel,
  currentStreak,
  isSolved,
  levelFor,
  makeProblem,
  nextProblem,
  OPS,
  problemText,
  solution,
  submit,
  summarize,
  type Answer,
  type Problem,
} from './engine';
import { normalizeSettings } from './settings';

/** Deterministic RNG (mulberry32) so problems are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const holds = (p: Problem) =>
  ({ add: p.a + p.b, sub: p.a - p.b, mul: p.a * p.b, div: p.a / p.b })[p.op] === p.c;

describe('makeProblem', () => {
  it('always gives a true equation with whole, non-negative numbers', () => {
    const rng = seeded(1);
    for (const op of OPS) {
      for (let level = 1; level <= 10; level++) {
        for (let i = 0; i < 50; i++) {
          const p = makeProblem(op, level, 'c', rng);
          expect(holds(p)).toBe(true);
          expect([p.a, p.b, p.c].every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
          if (op === 'div') expect(p.b).toBeGreaterThan(0);
        }
      }
    }
  });
  it('gets bigger numbers at higher levels', () => {
    const rng = seeded(2);
    const avg = (level: number) => {
      let sum = 0;
      for (let i = 0; i < 200; i++) sum += makeProblem('add', level, 'c', rng).c;
      return sum / 200;
    };
    expect(avg(10)).toBeGreaterThan(avg(5));
    expect(avg(5)).toBeGreaterThan(avg(1));
  });
});

describe('nextProblem', () => {
  it('uses only the chosen operation and hides the result', () => {
    const rng = seeded(3);
    for (let i = 0; i < 30; i++) {
      const p = nextProblem('mul', 3, undefined, rng);
      expect(p.op).toBe('mul');
      expect(p.hidden).toBe('c');
    }
  });
  it('mixed mode covers every operation; missing mode hides an operand', () => {
    const rng = seeded(4);
    const mixed = new Set(Array.from({ length: 100 }, () => nextProblem('mixed', 2, undefined, rng).op));
    expect(mixed).toEqual(new Set(OPS));
    for (let i = 0; i < 50; i++) {
      const p = nextProblem('missing', 2, undefined, rng);
      expect(['a', 'b']).toContain(p.hidden);
      expect(holds(p)).toBe(true);
    }
  });
  it('never repeats the previous problem', () => {
    const rng = seeded(5);
    let prev = nextProblem('add', 1, undefined, rng);
    for (let i = 0; i < 300; i++) {
      const p = nextProblem('add', 1, prev, rng);
      expect(p.a === prev.a && p.b === prev.b).toBe(false);
      prev = p;
    }
  });
});

describe('problemText and solution', () => {
  it('shows a ? in place of the hidden part', () => {
    expect(problemText({ op: 'mul', a: 7, b: 6, c: 42, hidden: 'b' })).toBe('7 × ? = 42');
    expect(problemText({ op: 'sub', a: 9, b: 4, c: 5, hidden: 'c' })).toBe('9 − 4 = ?');
    expect(solution({ op: 'div', a: 42, b: 6, c: 7, hidden: 'a' })).toBe(42);
  });
});

describe('levels', () => {
  it(`go up every ${CORRECT_PER_LEVEL} correct answers and stop at 10`, () => {
    expect(levelFor(1, 0)).toBe(1);
    expect(levelFor(1, CORRECT_PER_LEVEL - 1)).toBe(1);
    expect(levelFor(1, CORRECT_PER_LEVEL)).toBe(2);
    expect(levelFor(3, CORRECT_PER_LEVEL * 2)).toBe(5);
    expect(levelFor(5, 1000)).toBe(10);
  });
});

describe('submit', () => {
  it('records right and wrong answers, levels up and tracks the streak', () => {
    let s = createGame(normalizeSettings({ mode: 'add', startLevel: 2 }), seeded(6));
    const wrong = submit(s, solution(s.problem) + 1, 900);
    expect(wrong.outcome).toBe('wrong');
    expect(wrong.answer).toMatchObject({ correct: false, level: 2, rtMs: 900 });
    s = wrong.state;
    const ups: boolean[] = [];
    for (let i = 0; i < CORRECT_PER_LEVEL; i++) {
      expect(isSolved(s, String(solution(s.problem)))).toBe(true);
      const r = submit(s, solution(s.problem), 500);
      expect(r.outcome).toBe('correct');
      ups.push(Boolean(r.levelUp));
      s = r.state;
    }
    expect(ups).toEqual([false, false, false, true]);
    expect(currentLevel(s)).toBe(3);
    expect(currentStreak(s.answers)).toBe(CORRECT_PER_LEVEL);
    expect(s.answers).toHaveLength(CORRECT_PER_LEVEL + 1);
  });
  it('ignores input that is not a number', () => {
    const s = createGame(normalizeSettings({}), seeded(7));
    expect(submit(s, Number.NaN, 100).outcome).toBe('ignored');
    expect(isSolved(s, '')).toBe(false);
  });
});

describe('summarize', () => {
  const a = (correct: boolean, level = 1, rtMs = 1000): Answer => ({ text: '1 + 1 = ?', expected: 2, given: correct ? 2 : 3, correct, rtMs, level });
  it('counts per-minute rate, streaks and level points', () => {
    const answers = [
      ...Array.from({ length: 5 }, () => a(true, 1, 800)),
      a(false, 2, 2000),
      ...Array.from({ length: 6 }, () => a(true, 2, 1200)),
    ];
    expect(summarize(answers, 30)).toEqual({
      answered: 12,
      correct: 11,
      errors: 1,
      accuracy: 92,
      perMinute: 22,
      meanRtMs: 1018,
      bestStreak: 6,
      streakBonuses: 2,
      levelSum: 5 + 12,
      maxLevel: 2,
    });
  });
  it('handles an empty round', () => {
    expect(summarize([], 60)).toMatchObject({ correct: 0, accuracy: 0, perMinute: 0, meanRtMs: 0, bestStreak: 0 });
  });
});
