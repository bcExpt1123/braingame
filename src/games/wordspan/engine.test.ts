import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answerSame, answerWhich, createTrial, GAPS, isSame, maxFitLevel, OPTION_COUNT, stepStaircase, summarize, type Answer } from './engine';
import { DEFAULT_SETTINGS, normalizeSettings } from './settings';
import { WORD_LENGTHS, wordsOfLength } from './words';

describe('words', () => {
  it('has plenty of lowercase words of every length', () => {
    for (const len of WORD_LENGTHS) {
      const ws = wordsOfLength(len);
      expect(ws.length).toBeGreaterThanOrEqual(40);
      for (const w of ws) expect(w).toMatch(new RegExp(`^[a-z]{${len}}$`));
      expect(new Set(ws).size).toBe(ws.length);
    }
  });
});

describe('gap', () => {
  it('fits the gap and both words inside the field', () => {
    expect(GAPS[maxFitLevel(60, 4)]).toBe(40);
    expect(GAPS[maxFitLevel(30, 6)]).toBeLessThanOrEqual(30 - 12 - 2);
    expect(GAPS[maxFitLevel(30, 6)]).toBe(15);
    expect(maxFitLevel(5, 6)).toBe(0);
  });

  it('widens after two right in a row and narrows after a miss, within the cap', () => {
    let s = { level: 1, streak: 0 };
    s = stepStaircase(s, true);
    expect(s).toEqual({ level: 1, streak: 1 });
    s = stepStaircase(s, true);
    expect(s).toEqual({ level: 2, streak: 0 });
    s = stepStaircase(s, false);
    expect(s).toEqual({ level: 1, streak: 0 });
    expect(stepStaircase({ level: 0, streak: 0 }, false)).toEqual({ level: 0, streak: 0 });
    expect(stepStaircase({ level: 4, streak: 1 }, true, 4)).toEqual({ level: 4, streak: 0 });
    expect(stepStaircase({ level: 8, streak: 0 }, false, 3).level).toBe(2);
  });
});

describe('trials', () => {
  it('makes same and different pairs about half and half, different ones of the same length and first letter', () => {
    const rng = seededRng(5);
    let same = 0;
    for (let i = 0; i < 400; i++) {
      const t = createTrial('same', 5, 8, rng);
      expect(t.left).toHaveLength(5);
      expect(t.right).toHaveLength(5);
      if (isSame(t)) same++;
      else if (wordsOfLength(5).some((w) => w !== t.left && w[0] === t.left[0])) expect(t.right[0]).toBe(t.left[0]);
    }
    expect(same).toBeGreaterThan(160);
    expect(same).toBeLessThan(240);
  });

  it('offers six sorted words holding both different words shown', () => {
    const rng = seededRng(9);
    for (let i = 0; i < 100; i++) {
      const t = createTrial('which', 3, 10, rng);
      expect(t.left).not.toBe(t.right);
      expect(t.options).toHaveLength(OPTION_COUNT);
      expect(new Set(t.options).size).toBe(OPTION_COUNT);
      expect(t.options).toContain(t.left);
      expect(t.options).toContain(t.right);
      expect([...t.options].sort()).toEqual(t.options);
      for (const w of t.options) expect(w).toHaveLength(3);
    }
  });

  it('avoids repeating the last words when it can', () => {
    const rng = seededRng(2);
    const pool = wordsOfLength(4);
    const avoid = pool.slice(0, pool.length - 1);
    expect(createTrial('which', 4, 2, rng, avoid).left).toBe(pool[pool.length - 1]);
  });

  it('judges answers', () => {
    const same = { left: 'lamp', right: 'lamp', gap: 6, options: [] };
    expect(answerSame(same, 1, true).correct).toBe(true);
    expect(answerSame(same, 1, false).correct).toBe(false);
    const which = { left: 'lamp', right: 'moon', gap: 6, options: ['bark', 'lamp', 'lion', 'moon', 'nest', 'rope'] };
    expect(answerWhich(which, 1, ['moon', 'lamp'])).toMatchObject({ correct: true, found: 2 });
    expect(answerWhich(which, 1, ['moon', 'lion'])).toMatchObject({ correct: false, found: 1 });
  });
});

describe('summary', () => {
  const a = (gap: number, correct: boolean): Answer => ({ n: 0, gap, left: 'a', right: 'a', correct });

  it('finds the widest gap read reliably', () => {
    const answers = [a(4, true), a(6, true), a(8, true), a(10, true), a(12, false), a(10, true), a(12, true), a(15, false), a(12, false)];
    const s = summarize(answers);
    expect(s.right).toBe(6);
    expect(s.widestRight).toBe(12);
    expect(s.gapSum).toBe(4 + 6 + 8 + 10 + 10 + 12);
    // At 12 or wider: 1 of 4 right; at 10 or wider: 3 of 6 right; at 8 or wider: 4 of 7 right; at 6 or wider: 5 of 8.
    expect(s.reliableGap).toBe(4);
  });

  it('is 0 without enough flashes', () => {
    expect(summarize([a(10, true), a(12, true)]).reliableGap).toBe(0);
  });
});

describe('settings', () => {
  it('falls back to defaults for unknown values', () => {
    expect(normalizeSettings({ question: 'x', length: 9, flashMs: 5, trials: 7 })).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ question: 'which', length: 6, flashMs: 80, trials: 40 })).toEqual({ question: 'which', length: 6, flashMs: 80, trials: 40 });
  });
});
