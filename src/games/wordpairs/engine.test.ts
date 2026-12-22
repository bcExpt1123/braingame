import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  allItems,
  answer,
  cueOf,
  editDistance,
  isDone,
  itemKey,
  makePairs,
  matchTyped,
  MAX_TRIES,
  needsReview,
  nextRound,
  optionsFor,
  orderRound,
  pointsForTry,
  startProgress,
  summarize,
  targetOf,
} from './engine';
import { DEFAULT_SETTINGS, PAIR_COUNTS, normalizeSettings } from './settings';
import { PAIR_WORDS, WORD_GROUPS, related } from './words';
import { ENGLISH_WORDS } from '../typing/content';

describe('words', () => {
  it('uses only Typing words, each in one group', () => {
    const all = Object.values(WORD_GROUPS).flat();
    expect(new Set(all).size).toBe(all.length);
    for (const w of all) expect(ENGLISH_WORDS).toContain(w);
    expect(PAIR_WORDS.length).toBe(all.length);
  });

  it('treats the same group or the same start as related', () => {
    expect(related('apple', 'cherry')).toBe(true);
    expect(related('guitar', 'violin')).toBe(true);
    expect(related('butter', 'button')).toBe(true);
    expect(related('lantern', 'river')).toBe(false);
  });
});

describe('pairs', () => {
  it('deals the asked number of pairs of distinct, unrelated words', () => {
    for (const n of PAIR_COUNTS)
      for (let seed = 1; seed <= 20; seed++) {
        const pairs = makePairs(n, seededRng(seed));
        expect(pairs).toHaveLength(n);
        const words = pairs.flatMap((p) => [p.a, p.b]);
        expect(new Set(words).size).toBe(2 * n);
        for (const p of pairs) expect(related(p.a, p.b)).toBe(false);
      }
  });

  it('asks each pair forward, and backward too with both ways', () => {
    expect(allItems(3, 'forward')).toEqual([0, 1, 2].map((pair) => ({ pair, back: false })));
    expect(allItems(3, 'both')).toHaveLength(6);
    const pairs = [{ a: 'lamp', b: 'river' }];
    expect(cueOf(pairs, { pair: 0, back: false })).toBe('lamp');
    expect(targetOf(pairs, { pair: 0, back: true })).toBe('lamp');
  });

  it('avoids asking the same pair twice in a row', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const order = orderRound(allItems(6, 'both'), seededRng(seed));
      expect(order.filter((x, i) => i > 0 && order[i - 1].pair === x.pair)).toHaveLength(0);
    }
  });

  it('offers the right word and partners of other pairs from the same side', () => {
    const pairs = makePairs(8, seededRng(3));
    const it0 = { pair: 2, back: false };
    const opts = optionsFor(pairs, it0, seededRng(1));
    expect(opts).toHaveLength(4);
    expect(new Set(opts).size).toBe(4);
    expect(opts).toContain(pairs[2].b);
    for (const o of opts) expect(pairs.map((p) => p.b)).toContain(o);
    const back = optionsFor(pairs, { pair: 2, back: true }, seededRng(1));
    for (const o of back) expect(pairs.map((p) => p.a)).toContain(o);
  });
});

describe('typed answers', () => {
  it('forgives one letter in longer words only', () => {
    expect(editDistance('river', 'rivr')).toBe(1);
    expect(matchTyped(' River ', 'river')).toBe('exact');
    expect(matchTyped('rivr', 'river')).toBe('close');
    expect(matchTyped('lnatern', 'lantern')).toBe('wrong');
    expect(matchTyped('ciy', 'city')).toBe('wrong');
    expect(matchTyped('', 'river')).toBe('wrong');
  });
});

describe('progress', () => {
  it('brings missed questions back until all are known, scoring by try', () => {
    const items = allItems(3, 'forward');
    let p = startProgress(items, seededRng(2));
    const first = p.queue.map(itemKey);
    p = answer(p, true);
    p = answer(p, false);
    p = answer(p, true);
    expect(needsReview(p)).toBe(true);
    p = nextRound(p, seededRng(2));
    expect(p.round).toBe(2);
    expect(p.queue.map(itemKey)).toEqual([first[1]]);
    p = answer(p, true);
    expect(isDone(p)).toBe(true);
    const s = summarize(p, items);
    expect(s).toMatchObject({ firstTry: 2, later: 1, never: 0, points: 20 + 20 + 10, rounds: 2 });
  });

  it('gives up on a question after the last try', () => {
    const items = allItems(1, 'forward');
    let p = startProgress(items);
    for (let t = 1; t <= MAX_TRIES; t++) {
      p = answer(p, false);
      if (t < MAX_TRIES) p = nextRound(p);
    }
    expect(isDone(p)).toBe(true);
    expect(summarize(p, items)).toMatchObject({ firstTry: 0, later: 0, never: 1, points: 0 });
  });

  it('scores fewer points on later tries', () => {
    expect([1, 2, 3, 4, 5, 0].map(pointsForTry)).toEqual([20, 10, 5, 2, 2, 0]);
  });
});

describe('settings', () => {
  it('falls back to defaults for unknown values', () => {
    expect(normalizeSettings({ pairs: 5, studyS: 9, answer: 'say', direction: 'up' })).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ pairs: 16, studyS: 2, answer: 'type', direction: 'both' })).toEqual({ pairs: 16, studyS: 2, answer: 'type', direction: 'both' });
  });
});
