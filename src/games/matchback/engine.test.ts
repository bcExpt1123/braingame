import { describe, expect, it } from 'vitest';
import { answer, BACK, createGame, currentIndex, currentStreak, LURE_SHARE, MATCH_SHARE, MAX_RUN, multiplierFor, nextCard, summarize, type Answer } from './engine';
import { describeSettings, normalizeSettings } from './settings';

/** Deterministic RNG (mulberry32) so runs are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deal(count: number, setSize: number, seed: number): number[] {
  const rng = seeded(seed);
  const out: number[] = [];
  for (let i = 0; i < count; i++) out.push(nextCard(out, setSize, rng));
  return out;
}

describe('nextCard', () => {
  it('stays inside the card set and starts with two different cards', () => {
    for (const size of [4, 6, 8]) {
      for (let seed = 0; seed < 50; seed++) {
        const c = deal(3, size, seed);
        expect(c[0]).not.toBe(c[1]);
      }
      const c = deal(3000, size, size);
      expect(Math.min(...c)).toBe(0);
      expect(Math.max(...c)).toBe(size - 1);
    }
  });
  it('matches two back about 40% of the time, with 1-back lures among the rest, never more than 4 alike in a row', () => {
    for (const size of [4, 6, 8]) {
      const c = deal(20000, size, 100 + size);
      const kinds = c.slice(BACK).map((x, i) => x === c[i]);
      const share = kinds.filter(Boolean).length / kinds.length;
      expect(Math.abs(share - MATCH_SHARE)).toBeLessThan(0.015);
      const nonMatch = c.map((_, i) => i).filter((i) => i >= BACK && c[i] !== c[i - BACK]);
      const lures = nonMatch.filter((i) => c[i] === c[i - 1]).length / nonMatch.length;
      expect(lures).toBeGreaterThan(LURE_SHARE * 0.6);
      expect(lures).toBeLessThan(LURE_SHARE * 1.1);
      let len = 0;
      let longest = 0;
      kinds.forEach((k, i) => {
        len = i > 0 && k === kinds[i - 1] ? len + 1 : 1;
        longest = Math.max(longest, len);
      });
      expect(longest).toBeLessThanOrEqual(MAX_RUN);
    }
  });
});

describe('answer', () => {
  it('compares each card with the one two before and deals the next', () => {
    let s = createGame(normalizeSettings({}), seeded(5));
    expect(s.cards).toHaveLength(3);
    for (let i = 0; i < 40; i++) {
      const k = currentIndex(s);
      const match = s.cards[k] === s.cards[k - 2];
      const r = answer(s, match, 600, seeded(i));
      expect(r.answer.correct).toBe(true);
      expect(r.answer.lure).toBe(!match && s.cards[k] === s.cards[k - 1]);
      s = r.state;
      expect(s.cards).toHaveLength(i + 4);
    }
    const k = currentIndex(s);
    const wrong = answer(s, s.cards[k] !== s.cards[k - 2], 410.2);
    expect(wrong.answer).toMatchObject({ correct: false, rtMs: 410, multiplier: 0, points: 0 });
    expect(currentStreak(wrong.state.answers)).toBe(0);
  });
  it('calls a repeat of the last card a non-match', () => {
    const s = { cards: [1, 2, 2], answers: [], setSize: 4 };
    expect(answer(s, false, 300).answer).toMatchObject({ match: false, lure: true, correct: true });
    expect(answer({ ...s, cards: [1, 2, 1] }, true, 300).answer).toMatchObject({ match: true, lure: false, correct: true });
  });
  it('raises the multiplier every 5 right answers in a row, up to ×5', () => {
    expect([0, 4, 5, 10, 20, 50].map(multiplierFor)).toEqual([1, 1, 2, 3, 5, 5]);
  });
});

describe('summarize', () => {
  const a = (correct: boolean, rtMs: number, match = false, lure = false, multiplier = 1): Answer => ({
    match, lure, said: correct === match, correct, rtMs, multiplier: correct ? multiplier : 0, points: correct ? multiplier * 10 : 0,
  });
  it('counts answers, matches caught, lure errors, streaks and points', () => {
    expect(summarize([a(true, 500, true), a(false, 400, false, true), a(true, 700), a(false, 300, true), a(true, 900, false, true, 2)], 60)).toEqual({
      answered: 5,
      correct: 3,
      wrong: 2,
      accuracy: 60,
      perMinute: 3,
      medianRtMs: 700,
      hits: 1,
      matches: 2,
      lureErrors: 1,
      bestStreak: 1,
      topMultiplier: 2,
      points: 40,
    });
    expect(summarize([], 60)).toMatchObject({ correct: 0, accuracy: 0, medianRtMs: 0, matches: 0 });
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ durationSec: 30, setSize: 5 })).toEqual({ durationSec: 60, setSize: 6 });
    expect(normalizeSettings({ durationSec: '90', setSize: '8' })).toEqual({ durationSec: 90, setSize: 8 });
    expect(describeSettings(normalizeSettings(null))).toBe('60 s · 6 cards');
  });
});
