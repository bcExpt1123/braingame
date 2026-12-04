import { describe, expect, it } from 'vitest';
import {
  answer,
  createGame,
  currentPuzzle,
  DIMENSIONS,
  makePuzzle,
  makeRule,
  MAX_COUNT,
  SIZE_LEVELS,
  summarize,
  TERMS,
  tileKey,
  tileText,
  TURNABLE,
  visualRotation,
} from './engine';
import { describeSettings, normalizeSettings } from './settings';

/** Deterministic RNG (mulberry32). */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('rules', () => {
  it('keep every value in range over the whole row', () => {
    for (let seed = 0; seed < 200; seed++) {
      for (const dim of DIMENSIONS) {
        const r = makeRule(dim, seeded(seed));
        for (let i = 0; i <= TERMS; i++) {
          const v = r.at(i);
          expect(Number.isInteger(v)).toBe(true);
          if (dim === 'size') expect(v >= 0 && v < SIZE_LEVELS).toBe(true);
          if (dim === 'count') expect(v >= 1 && v <= MAX_COUNT).toBe(true);
          if (dim === 'color') expect(v >= 0 && v < 6).toBe(true);
          if (dim === 'rotation') expect(v >= 0 && v < 360 && v % 45 === 0).toBe(true);
        }
        // A rule always changes something between neighbours.
        expect(r.at(0)).not.toBe(r.at(1));
      }
    }
  });
});

describe('makePuzzle', () => {
  it('builds rows that follow their rules, with four different-looking choices and one answer', () => {
    for (const rules of [1, 2, 3]) {
      for (let seed = 0; seed < 300; seed++) {
        const p = makePuzzle(rules, seeded(seed * 7 + rules));
        expect(p.rules).toHaveLength(rules);
        expect(new Set(p.rules.map((r) => r.dim)).size).toBe(rules);
        expect(p.terms).toHaveLength(TERMS);
        for (const r of p.rules) {
          p.terms.forEach((t, i) => expect(t[r.dim]).toBe(r.at(i)));
          expect(p.answer[r.dim]).toBe(r.at(TERMS));
        }
        // Features without a rule stay the same along the row.
        for (const d of DIMENSIONS.filter((d) => !p.rules.some((r) => r.dim === d))) {
          for (const t of p.terms) expect(t[d]).toBe(p.answer[d]);
        }
        if (p.rules.some((r) => r.dim === 'rotation')) {
          expect(TURNABLE).toContain(p.answer.shape);
          // Each turn can be seen: neighbours never look the same.
          for (let i = 1; i < TERMS; i++) expect(tileKey(p.terms[i])).not.toBe(tileKey(p.terms[i - 1]));
        }
        expect(p.options).toHaveLength(4);
        expect(new Set(p.options.map(tileKey)).size).toBe(4);
        expect(tileKey(p.options[p.answerIndex])).toBe(tileKey(p.answer));
        expect(p.options.filter((o) => tileKey(o) === tileKey(p.answer))).toHaveLength(1);
      }
    }
  });
  it('makes wrong choices near misses: one feature off, mostly a changing one', () => {
    let onChanging = 0;
    let total = 0;
    for (let seed = 0; seed < 200; seed++) {
      const p = makePuzzle(2, seeded(seed));
      p.options.forEach((o, i) => {
        if (i === p.answerIndex) return;
        const diff = (['shape', ...DIMENSIONS] as const).filter((d) => o[d] !== p.answer[d]);
        expect(diff).toHaveLength(1);
        total++;
        if (p.rules.some((r) => r.dim === diff[0])) onChanging++;
      });
    }
    expect(onChanging / total).toBeGreaterThan(0.6);
  });
});

describe('game', () => {
  it('records answers and timeouts and ends after the last puzzle', () => {
    let s = createGame(normalizeSettings({ rules: 1, puzzles: 10 }), seeded(1));
    const p0 = currentPuzzle(s)!;
    let r = answer(s, p0.answerIndex, 2000);
    expect(r.outcome).toBe('next');
    expect(r.answer).toEqual({ choice: p0.answerIndex, correct: true, rtMs: 2000 });
    s = r.state;
    const p1 = currentPuzzle(s)!;
    s = answer(s, (p1.answerIndex + 1) % 4, 3000).state;
    s = answer(s, null, 20000).state;
    expect(answer(s, 7, 0).outcome).toBe('ignored');
    for (let i = 3; i < 9; i++) s = answer(s, currentPuzzle(s)!.answerIndex, 1000).state;
    r = answer(s, currentPuzzle(s)!.answerIndex, 1000);
    expect(r.outcome).toBe('done');
    expect(answer(r.state, 0, 0).outcome).toBe('ignored');
    expect(summarize(r.state)).toMatchObject({ answered: 10, correct: 8, wrong: 1, timeouts: 1 });
  });
  it('folds rotation by symmetry and describes tiles', () => {
    expect(visualRotation('square', 270)).toBe(0);
    expect(visualRotation('triangle', 135)).toBe(15);
    expect(visualRotation('ell', 135)).toBe(135);
    expect(visualRotation('circle', 45)).toBe(0);
    expect(tileText({ shape: 'arrow', size: 3, color: 0, rotation: 90, count: 2 })).toBe('2 large red arrows turned 90°');
    expect(tileText({ shape: 'ell', size: 0, color: 4, rotation: 0, count: 1 })).toBe('1 tiny blue L shape');
    expect(describeSettings(normalizeSettings({ rules: 9, timeLimit: 10 }))).toBe('2 rules · 10 puzzles · 10 s each');
  });
});
