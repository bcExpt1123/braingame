import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import type { CardFace } from './cards';
import { answer, BACK, createGame, currentIndex, currentStreak, isLure, kindAt, KINDS, MAX_RUN, nextCard, summarize, type Kind } from './engine';
import { normalizeSettings } from './settings';

const c = (picture: number, color: number): CardFace => ({ picture, color });

function deal(count: number, pictures: number, colors: number, seed: number): CardFace[] {
  const rng = seededRng(seed);
  const out: CardFace[] = [];
  for (let i = 0; i < count; i++) out.push(nextCard(out, pictures, colors, rng));
  return out;
}

describe('kindAt and isLure', () => {
  it('compares picture and color with the card two before', () => {
    expect(kindAt([c(1, 1), c(2, 2), c(1, 1)], 2)).toBe('both');
    expect(kindAt([c(1, 1), c(2, 2), c(1, 3)], 2)).toBe('picture');
    expect(kindAt([c(1, 1), c(2, 2), c(3, 1)], 2)).toBe('color');
    expect(kindAt([c(1, 1), c(2, 2), c(3, 3)], 2)).toBe('neither');
  });
  it('flags a feature copied from the card just before', () => {
    expect(isLure([c(1, 1), c(2, 2), c(2, 3)], 2)).toBe(true);
    expect(isLure([c(1, 1), c(2, 2), c(3, 2)], 2)).toBe(true);
    expect(isLure([c(1, 1), c(2, 2), c(3, 3)], 2)).toBe(false);
    // Matching two back isn't a lure, even when the card before has it too.
    expect(isLure([c(1, 1), c(1, 2), c(1, 3)], 2)).toBe(false);
  });
});

describe('nextCard', () => {
  it('stays inside the sets and starts with two cards that differ in both features', () => {
    for (const [p, col] of [[4, 4], [6, 5], [8, 6]]) {
      const cards = deal(3000, p, col, p * 10 + col);
      expect(cards[0].picture).not.toBe(cards[1].picture);
      expect(cards[0].color).not.toBe(cards[1].color);
      expect(Math.max(...cards.map((x) => x.picture))).toBe(p - 1);
      expect(Math.max(...cards.map((x) => x.color))).toBe(col - 1);
      expect(Math.min(...cards.map((x) => Math.min(x.picture, x.color)))).toBe(0);
    }
  });
  it('gives each kind about a quarter, never more than 3 in a row, with lures among them', () => {
    const cards = deal(20000, 6, 5, 3);
    const kinds: Kind[] = [];
    for (let i = BACK; i < cards.length; i++) kinds.push(kindAt(cards, i));
    for (const k of KINDS) {
      const share = kinds.filter((x) => x === k).length / kinds.length;
      expect(share).toBeGreaterThan(0.22);
      expect(share).toBeLessThan(0.28);
    }
    let len = 0;
    let longest = 0;
    kinds.forEach((k, i) => {
      len = i > 0 && k === kinds[i - 1] ? len + 1 : 1;
      longest = Math.max(longest, len);
    });
    expect(longest).toBeLessThanOrEqual(MAX_RUN);
    let lures = 0;
    for (let i = BACK; i < cards.length; i++) if (isLure(cards, i)) lures++;
    expect(lures / kinds.length).toBeGreaterThan(0.2);
  });
});

describe('answer and summarize', () => {
  it('scores the four-way answer and keeps a streak', () => {
    let s = createGame(normalizeSettings({}), seededRng(8));
    for (let i = 0; i < 11; i++) {
      const kind = kindAt(s.cards, currentIndex(s));
      s = answer(s, kind, 600, seededRng(i)).state;
    }
    expect(currentStreak(s.answers)).toBe(11);
    expect(s.answers[10]).toMatchObject({ multiplier: 3, points: 45 });
    const kind = kindAt(s.cards, currentIndex(s));
    const wrong = answer(s, kind === 'both' ? 'neither' : 'both', 700);
    expect(wrong.answer).toMatchObject({ correct: false, points: 0 });
    const sum = summarize(wrong.state.answers, 60);
    expect(sum).toMatchObject({ answered: 12, correct: 11, wrong: 1, bestStreak: 11 });
    expect(KINDS.reduce((t, k) => t + sum.byKind[k].total, 0)).toBe(12);
  });
});
