import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { dealSet, LETTERS, makeSum, MAX_SIZE, MIN_SIZE, nextSize, pointsPerLetter, rightSpots, scoreSet, sumFactor, summarize } from './engine';

/** Works out a sum's text ("a op b [op c] = shown") and says whether it is true. */
function check(text: string): boolean {
  const [lhs, shown] = text.split(' = ');
  const value = Function(`return ${lhs.replace('×', '*').replace('−', '-')}`)() as number;
  return value === Number(shown);
}

describe('makeSum', () => {
  it('labels each sum right, is true about half the time and never shows a negative number', () => {
    const rng = seededRng(4);
    for (const level of ['easy', 'medium', 'hard'] as const) {
      let yes = 0;
      for (let i = 0; i < 2000; i++) {
        const s = makeSum(level, rng);
        expect(check(s.text)).toBe(s.correct);
        expect(s.text).not.toMatch(/= -/);
        if (s.correct) yes++;
      }
      expect(Math.abs(yes / 2000 - 0.5)).toBeLessThan(0.04);
    }
  });
  it('keeps easy sums to single digits and hard sums to a product', () => {
    expect(makeSum('easy', seededRng(1)).text).toMatch(/^\d [+−] \d = \d+$/);
    expect(makeSum('hard', seededRng(1)).text).toMatch(/^\d × \d [+−] \d = \d+$/);
  });
});

describe('sets', () => {
  it('deals distinct letters from the set, one sum each', () => {
    const p = dealSet(7, 'medium', seededRng(2));
    expect(new Set(p.letters).size).toBe(7);
    expect(p.letters.every((l) => (LETTERS as readonly string[]).includes(l))).toBe(true);
    expect(p.sums).toHaveLength(7);
    expect(LETTERS).not.toContain('N');
    expect(LETTERS).not.toContain('P');
    expect(LETTERS).not.toContain('S');
  });
  it('counts letters in their right spot only', () => {
    expect(rightSpots(['F', 'H', 'J'], ['F', 'J', 'H'])).toBe(1);
    expect(rightSpots(['F', 'H', 'J'], [null, 'H', 'J'])).toBe(2);
  });
  it('keeps letters in full from 85% of sums right and scales them down below', () => {
    expect(sumFactor(6, 7)).toBe(1);
    expect(sumFactor(5, 7)).toBe(0.84);
    expect(sumFactor(0, 4)).toBe(0);
  });
  it('scores a set by letters in place, set size and sums', () => {
    const p = { size: 4, letters: ['F', 'H', 'J', 'K'], sums: [true, false, true, true].map((c) => ({ text: '', correct: c })) };
    const all = scoreSet(p, ['F', 'H', 'J', 'K'], [true, false, true, true]);
    expect(all).toMatchObject({ right: 4, sumsRight: 4, factor: 1, points: 4 * pointsPerLetter(4) });
    const skipped = scoreSet(p, ['F', 'H', 'J', 'K'], [null, null, null, null]);
    expect(skipped).toMatchObject({ sumsRight: 0, sumsMissed: 4, factor: 0, points: 0 });
    const half = scoreSet(p, ['F', 'H', null, null], [true, false, false, false]);
    expect(half).toMatchObject({ right: 2, sumsRight: 2, factor: 0.59, points: Math.round(2 * 20 * 0.59) });
  });
  it('grows after a perfect set with the sums kept up and shrinks after half or fewer', () => {
    expect(nextSize(4, 4, true)).toBe(5);
    expect(nextSize(4, 4, false)).toBe(4);
    expect(nextSize(4, 3, true)).toBe(4);
    expect(nextSize(4, 2, true)).toBe(3);
    expect(nextSize(MAX_SIZE, MAX_SIZE, true)).toBe(MAX_SIZE);
    expect(nextSize(MIN_SIZE, 0, true)).toBe(MIN_SIZE);
  });
  it('summarizes the game', () => {
    const r = (size: number, right: number, sumsRight: number, points: number) => ({ size, letters: [], recalled: [], right, sumsRight, sumsMissed: 0, factor: 1, points });
    expect(summarize([r(3, 3, 3, 45), r(4, 2, 4, 40), r(4, 4, 3, 80)])).toEqual({ sets: 3, letters: 11, lettersRight: 9, sums: 11, sumsRight: 10, sumAccuracy: 91, bestSpan: 4, points: 165 });
  });
});
