import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { WORDS } from '../anagram/words';
import { addPage, alter, answer, createGame, firstDifference, makeRow, MAX_RUN, PAGE_SIZE, summarize, type Change, type Row } from './engine';
import { CONTENTS, describeSettings, LENGTHS, normalizeSettings } from './settings';

const base = normalizeSettings({});

function deal(pages: number, settings = base, seed = 1): Row[] {
  const rng = seededRng(seed);
  let rows: Row[] = [];
  for (let i = 0; i < pages; i++) rows = addPage(rows, settings, rng);
  return rows;
}

describe('alter', () => {
  it('always changes the text, whatever the word and the change', () => {
    const rng = seededRng(3);
    for (const word of [...Object.values(WORDS).flat(), '1111', '0000', '48261']) {
      for (const change of ['swap', 'replace', 'drop'] as Change[]) {
        const out = alter(word, change, rng);
        expect(out).not.toBe(word);
        expect(out.length).toBe(change === 'drop' ? word.length - 1 : word.length);
      }
    }
  });
  it('swaps only neighbours that differ', () => {
    for (let s = 0; s < 40; s++) expect(['abll', 'blal']).toContain(alter('ball', 'swap', seededRng(s)));
  });
});

describe('makeRow', () => {
  it('different pairs always differ and same pairs always match', () => {
    const rng = seededRng(7);
    for (const content of CONTENTS) {
      for (const length of LENGTHS) {
        const s = { ...base, content, length };
        for (let i = 0; i < 1500; i++) {
          const d = makeRow(s, false, rng);
          expect(d.left).not.toBe(d.right);
          expect(d.change).not.toBeNull();
          const m = makeRow(s, true, rng);
          expect(m.left).toBe(m.right);
          expect(m.change).toBeNull();
        }
      }
    }
  });
  it('uses the chosen content', () => {
    const rng = seededRng(11);
    const kinds = (content: 'words' | 'numbers' | 'mixed') =>
      new Set(Array.from({ length: 200 }, () => (/^\d+$/.test(makeRow({ ...base, content }, false, rng).left) ? 'number' : 'word')));
    expect([...kinds('words')]).toEqual(['word']);
    expect([...kinds('numbers')]).toEqual(['number']);
    expect(kinds('mixed').size).toBe(2);
  });
  it('gives nothing away in one column: odd spellings are as common in same rows as in different ones', () => {
    const rng = seededRng(5);
    const real = new Set(WORDS[6]);
    const oddShare = (same: boolean) => Array.from({ length: 4000 }, () => makeRow(base, same, rng)).filter((r) => !real.has(r.left)).length / 4000;
    expect(Math.abs(oddShare(true) - oddShare(false))).toBeLessThan(0.05);
  });
});

describe('addPage', () => {
  it('makes about half the rows match, with no long runs and no repeats on a page', () => {
    const rows = deal(500);
    expect(rows).toHaveLength(500 * PAGE_SIZE);
    const share = rows.filter((r) => r.same).length / rows.length;
    expect(Math.abs(share - 0.5)).toBeLessThan(0.03);
    let run = 0;
    rows.forEach((r, i) => {
      run = i > 0 && rows[i - 1].same === r.same ? run + 1 : 1;
      expect(run).toBeLessThanOrEqual(MAX_RUN);
    });
    for (let p = 0; p < rows.length; p += PAGE_SIZE) {
      expect(new Set(rows.slice(p, p + PAGE_SIZE).map((r) => r.left)).size).toBe(PAGE_SIZE);
    }
  });
});

describe('answer', () => {
  it('checks the current row and deals a new page after the last one', () => {
    let s = createGame(base, seededRng(2));
    for (let i = 0; i < PAGE_SIZE; i++) {
      expect(s.rows).toHaveLength(PAGE_SIZE);
      const r = answer(s, base, s.rows[i].same, 500.4, seededRng(i));
      expect(r.answer).toEqual({ said: s.rows[i].same, correct: true, rtMs: 500 });
      s = r.state;
    }
    expect(s.rows).toHaveLength(PAGE_SIZE * 2);
    expect(answer(s, base, !s.rows[PAGE_SIZE].same, 300).answer.correct).toBe(false);
  });
});

describe('firstDifference', () => {
  const row = (left: string, right: string): Row => ({ left, right, same: left === right, change: null });
  it('finds the first place the two sides differ', () => {
    expect(firstDifference(row('form', 'from'))).toBe(1);
    expect(firstDifference(row('plane', 'plan'))).toBe(4);
    expect(firstDifference(row('same', 'same'))).toBe(-1);
  });
});

describe('summarize', () => {
  it('counts right and wrong rows, both kinds of mistake, speed and streak', () => {
    const a = (said: boolean, correct: boolean, rtMs: number) => ({ said, correct, rtMs });
    const answers = [a(true, true, 400), a(false, true, 600), a(true, false, 200), a(false, false, 100), a(true, true, 800)];
    expect(summarize({ rows: [], answers }, 45)).toEqual({
      answered: 5, correct: 3, wrong: 2, accuracy: 60, perMinute: 4, medianRtMs: 600, bestStreak: 2, missed: 1, falseAlarms: 1,
    });
    expect(summarize({ rows: [], answers: [] }, 60)).toMatchObject({ answered: 0, accuracy: 0, medianRtMs: 0 });
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ content: 'emoji', length: 5, durationSec: 10 })).toEqual({ content: 'words', length: 6, durationSec: 60 });
    expect(normalizeSettings({ content: 'mixed', length: '8', durationSec: '90' })).toEqual({ content: 'mixed', length: 8, durationSec: 90 });
    expect(describeSettings(normalizeSettings(null))).toBe('60 s · words · 6 characters');
  });
});
