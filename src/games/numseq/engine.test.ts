import { describe, expect, it } from 'vitest';
import {
  buildPuzzles,
  createGame,
  currentPuzzle,
  isDone,
  isSolved,
  levelFor,
  makePuzzle,
  MAX_LEVEL,
  MAX_VALUE,
  PATTERN_POOLS,
  submit,
  summarize,
  type PatternKind,
} from './engine';
import { describeSettings, normalizeSettings } from './settings';

/** Deterministic RNG (mulberry32) so puzzles are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ALL = PATTERN_POOLS.all;

describe('makePuzzle', () => {
  it('keeps every term and answer a whole number in 1…9999 at every level', () => {
    for (const kind of ALL) {
      for (let level = 1; level <= MAX_LEVEL; level++) {
        for (let seed = 0; seed < 200; seed++) {
          const p = makePuzzle(kind, level, seeded(seed * 31 + level));
          for (const v of [...p.terms, p.answer]) {
            expect(Number.isInteger(v)).toBe(true);
            expect(v).toBeGreaterThanOrEqual(1);
            expect(v).toBeLessThanOrEqual(MAX_VALUE);
          }
          expect(p.terms.length).toBe(kind === 'interleaved' ? 6 : 5);
          expect(p.rule.length).toBeGreaterThan(5);
        }
      }
    }
  });

  /** Checks that the answer follows from the terms by the kind's rule. */
  const follows: Record<PatternKind, (t: number[], a: number) => boolean> = {
    arithmetic: (t, a) => t.every((v, i) => i === 0 || v - t[i - 1] === t[1] - t[0]) && a - t[4] === t[1] - t[0],
    geometric: (t, a) => t.every((v, i) => i === 0 || v === t[i - 1] * (t[1] / t[0])) && a === t[4] * (t[1] / t[0]),
    interleaved: (t, a) => t[2] - t[0] === t[4] - t[2] && t[3] - t[1] === t[5] - t[3] && a === t[4] + (t[2] - t[0]),
    growing: (t, a) => {
      const d = [...t, a].slice(1).map((v, i) => v - [...t, a][i]);
      return d.every((x, i) => i === 0 || x - d[i - 1] === d[1] - d[0]) && d[1] > d[0];
    },
    sum: (t, a) => t.every((v, i) => i < 2 || v === t[i - 1] + t[i - 2]) && a === t[3] + t[4],
    // n² + c for consecutive n: the differences are consecutive odd numbers, so they grow by exactly 2.
    squares: (t, a) => {
      const all = [...t, a];
      const d = all.slice(1).map((v, i) => v - all[i]);
      return d[0] % 2 === 1 && d.every((x, i) => i === 0 || x - d[i - 1] === 2);
    },
    alternating: (t, a) => {
      const p = t[1] - t[0];
      const q = t[2] / t[1];
      return t[3] === t[2] + p && t[4] === t[3] * q && a === t[4] + p;
    },
  };
  it('gives the answer that follows the rule', () => {
    for (const kind of ALL) {
      for (let seed = 0; seed < 100; seed++) {
        const p = makePuzzle(kind, 1 + (seed % MAX_LEVEL), seeded(seed));
        expect(follows[kind](p.terms, p.answer), `${kind}: ${p.terms} → ${p.answer}`).toBe(true);
      }
    }
  });
  it('writes readable rules', () => {
    expect(makePuzzle('geometric', 1, () => 0).rule).toBe('×2 each time');
    expect(makePuzzle('sum', 1, () => 0).rule).toBe('each number is the sum of the two before it');
    expect(makePuzzle('arithmetic', 1, () => 0).rule).toBe('+2 each time');
  });
});

describe('buildPuzzles', () => {
  it('ramps the level from 1 to 4 and never repeats a kind back to back', () => {
    expect([0, 2, 3, 5, 7, 9].map((i) => levelFor(i, 10))).toEqual([1, 1, 2, 3, 3, 4]);
    for (let seed = 0; seed < 20; seed++) {
      const list = buildPuzzles(normalizeSettings({ puzzles: 20, patterns: 'all' }), seeded(seed));
      expect(list).toHaveLength(20);
      expect(list[0].level).toBe(1);
      expect(list.at(-1)!.level).toBe(4);
      for (let i = 1; i < list.length; i++) expect(list[i].kind).not.toBe(list[i - 1].kind);
    }
  });
  it('uses only the basic kinds in basic mode', () => {
    const kinds = new Set(buildPuzzles(normalizeSettings({ puzzles: 20, patterns: 'basic' }), seeded(3)).map((p) => p.kind));
    expect([...kinds].every((k) => PATTERN_POOLS.basic.includes(k))).toBe(true);
    expect(kinds.size).toBe(3);
  });
});

describe('submit', () => {
  it('takes right and wrong answers, finishes, and spots a typed right answer', () => {
    let s = createGame(normalizeSettings({ puzzles: 10 }), seeded(4));
    const p = currentPuzzle(s)!;
    expect(isSolved(s, String(p.answer))).toBe(true);
    expect(isSolved(s, String(p.answer + 1))).toBe(false);
    expect(isSolved(s, '')).toBe(false);
    const wrong = submit(s, p.answer + 1, 5000);
    expect(wrong.outcome).toBe('wrong');
    expect(wrong.answer).toEqual({ given: p.answer + 1, correct: false, rtMs: 5000 });
    s = wrong.state;
    const outcomes: string[] = [];
    while (!isDone(s)) {
      const r = submit(s, currentPuzzle(s)!.answer, 3000);
      outcomes.push(r.outcome);
      s = r.state;
    }
    expect(outcomes.slice(0, -1).every((o) => o === 'correct')).toBe(true);
    expect(outcomes.at(-1)).toBe('done');
    expect(submit(s, 1, 1).outcome).toBe('ignored');

    const sum = summarize(s);
    expect(sum).toMatchObject({ answered: 10, correct: 9, errors: 1, accuracy: 90, medianRtMs: 3000 });
    expect(sum.levelSum).toBe(s.puzzles.slice(1).reduce((t, x) => t + x.level, 0));
    const total = Object.values(sum.byKind).reduce((t, v) => t + v!.total, 0);
    expect(total).toBe(10);
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ puzzles: 3, patterns: 'weird' })).toEqual({ puzzles: 10, patterns: 'all' });
    expect(describeSettings(normalizeSettings({ puzzles: 15, patterns: 'basic' }))).toBe('15 puzzles · basic');
  });
});
