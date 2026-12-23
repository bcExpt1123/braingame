import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answer, createGame, currentIndex, currentStreak, INTRO_COUNT, kindAt, kinds, MAX_RUN, nextSymbol, summarize, type Kind } from './engine';
import { normalizeSettings } from './settings';

function run(count: number, symbolCount: number, seed: number): number[] {
  const rng = seededRng(seed);
  const out: number[] = [];
  for (let i = 0; i < count; i++) out.push(nextSymbol(out, symbolCount, rng));
  return out;
}

describe('kindAt', () => {
  it('compares with the last symbol first, then the one before it', () => {
    expect(kindAt([1, 2, 2], 2)).toBe('last');
    expect(kindAt([1, 2, 1], 2)).toBe('before');
    expect(kindAt([1, 2, 3], 2)).toBe('neither');
    // Matching both counts as "last".
    expect(kindAt([4, 4, 4], 2)).toBe('last');
  });
});

describe('nextSymbol', () => {
  it('starts with two different symbols and stays inside the set', () => {
    for (const n of [4, 5, 6]) {
      const s = run(3000, n, n);
      expect(s[0]).not.toBe(s[1]);
      expect(Math.min(...s)).toBe(0);
      expect(Math.max(...s)).toBe(n - 1);
    }
  });
  it('mixes the three kinds and never repeats one more than 3 times in a row', () => {
    for (const seed of [1, 2, 3]) {
      const k = kinds(run(20000, 5, seed));
      const share = (kind: Kind) => k.filter((x) => x === kind).length / k.length;
      for (const kind of ['last', 'before', 'neither'] as const) {
        expect(share(kind)).toBeGreaterThan(0.3);
        expect(share(kind)).toBeLessThan(0.37);
      }
      let len = 0;
      let longest = 0;
      k.forEach((x, i) => {
        len = i > 0 && x === k[i - 1] ? len + 1 : 1;
        longest = Math.max(longest, len);
      });
      expect(longest).toBeLessThanOrEqual(MAX_RUN);
    }
  });
});

describe('answer', () => {
  it('scores against the kind on screen, misses included, and draws the next symbol', () => {
    let s = createGame(normalizeSettings({}), seededRng(4));
    expect(s.symbols).toHaveLength(INTRO_COUNT + 1);
    for (let i = 0; i < 12; i++) {
      const kind = kindAt(s.symbols, currentIndex(s));
      const r = answer(s, kind, 500, seededRng(i));
      expect(r.answer).toMatchObject({ kind, correct: true });
      s = r.state;
    }
    expect(currentStreak(s.answers)).toBe(12);
    // Streak ×3 after 10 in a row.
    expect(s.answers[10].multiplier).toBe(3);
    expect(s.answers[10].points).toBe(45);
    const miss = answer(s, null, 2000);
    expect(miss.answer).toMatchObject({ correct: false, said: null, multiplier: 0, points: 0 });
    expect(currentStreak(miss.state.answers)).toBe(0);
  });
});

describe('summarize', () => {
  it('counts right, wrong and missed separately, and per kind', () => {
    const a = (kind: Kind, said: Kind | null, rtMs = 400) => ({ kind, said, correct: kind === said, rtMs, multiplier: kind === said ? 1 : 0, points: kind === said ? 15 : 0 });
    const s = summarize([a('last', 'last', 300), a('before', 'neither'), a('neither', null, 2000), a('before', 'before', 500)], 60);
    expect(s).toMatchObject({ answered: 4, correct: 2, wrong: 1, missed: 1, accuracy: 50, medianRtMs: 400, bestStreak: 1, points: 30 });
    expect(s.byKind.before).toEqual({ right: 1, total: 2 });
  });
});
