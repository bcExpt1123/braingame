import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answerRow, BOTH_BONUS, clean, endPoints, itemLength, LETTERS, makePyramid, MAX_GAP, maxFitGap, MIN_GAP, randomItem, rowGaps, rowPoints, summarize } from './engine';
import { DEFAULT_SETTINGS, normalizeSettings } from './settings';

describe('items', () => {
  it('draws digits, letters without look-alikes, and two-digit numbers', () => {
    const rng = seededRng(3);
    for (let i = 0; i < 200; i++) {
      expect(randomItem('digits', rng)).toMatch(/^\d$/);
      expect(LETTERS).toContain(randomItem('letters', rng));
      const n = Number(randomItem('numbers', rng));
      expect(n).toBeGreaterThanOrEqual(10);
      expect(n).toBeLessThanOrEqual(99);
    }
    for (const c of 'IOQ') expect(LETTERS).not.toContain(c);
    expect(itemLength('numbers')).toBe(2);
  });
});

describe('pyramid', () => {
  it('fits the widest row to the field', () => {
    expect(maxFitGap(60, 'digits')).toBe(44);
    expect(maxFitGap(30, 'numbers')).toBe(30 - 4 - 2);
    expect(maxFitGap(5, 'digits')).toBe(MIN_GAP + 2);
    expect(maxFitGap(999, 'letters')).toBe(MAX_GAP);
  });

  it('widens every row, from the narrowest to the widest', () => {
    for (const rows of [5, 7, 10]) {
      const g = rowGaps(rows, 30);
      expect(g).toHaveLength(rows);
      expect(g[0]).toBe(MIN_GAP);
      expect(g[rows - 1]).toBe(30);
      for (let i = 1; i < rows; i++) expect(g[i]).toBeGreaterThan(g[i - 1]);
    }
  });

  it('never repeats an item at both ends of a row', () => {
    const rows = makePyramid('digits', rowGaps(10, 40), seededRng(1));
    expect(rows).toHaveLength(10);
    for (const r of rows) expect(r.left).not.toBe(r.right);
  });
});

describe('answers', () => {
  const row = { left: 'K', right: 'T', gap: 20 };

  it('accepts lower case and spaces', () => {
    expect(clean(' k ')).toBe('K');
    expect(answerRow(row, 0, 3, 'k', ' t')).toMatchObject({ leftOk: true, rightOk: true });
    expect(answerRow(row, 0, 3, 'k', 'x')).toMatchObject({ leftOk: true, rightOk: false });
  });

  it('scores more for wider rows and a bonus for both ends', () => {
    expect(endPoints(0)).toBe(5);
    expect(endPoints(20)).toBe(10);
    expect(rowPoints(answerRow(row, 0, 0, 'K', 'T'))).toBe(2 * 10 + BOTH_BONUS);
    expect(rowPoints(answerRow(row, 0, 0, 'K', ''))).toBe(10);
    expect(rowPoints(answerRow(row, 0, 0, '', ''))).toBe(0);
  });

  it('summarizes ends, rows with both, and the widest row with both right', () => {
    const s = summarize([answerRow({ left: '1', right: '2', gap: 4 }, 0, 0, '1', '2'), answerRow({ left: '3', right: '4', gap: 12 }, 0, 1, '3', '9'), answerRow({ left: '5', right: '6', gap: 20 }, 0, 2, '5', '6')]);
    expect(s).toMatchObject({ rows: 3, ends: 5, bothRows: 2, widestBoth: 20, leftRight: 3, rightRight: 2 });
  });
});

describe('settings', () => {
  it('falls back to defaults for unknown values', () => {
    expect(normalizeSettings({ content: 'emoji', rows: 4, rowMs: 1, pyramids: 9 })).toEqual(DEFAULT_SETTINGS);
  });
});
