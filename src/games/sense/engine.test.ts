import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answer, balancedOrder, BLOCK, countWords, createGame, isDone, MAX_RUN, summarize, type Answer } from './engine';
import { NONSENSE, SENSE } from './sentences';
import { describeSettings, LENGTHS, normalizeSettings, WORD_RANGE } from './settings';

const base = normalizeSettings({});

describe('sentences', () => {
  it('are all different, whatever the case', () => {
    const all = [SENSE, NONSENSE].flatMap((s) => Object.values(s).flat()).map((t) => t.toLowerCase());
    expect(new Set(all).size).toBe(all.length);
  });
  it('have the length of their level, start with a capital and end with a full stop', () => {
    for (const level of ['short', 'medium', 'long'] as const) {
      const [min, max] = WORD_RANGE[level];
      expect(SENSE[level]).toHaveLength(NONSENSE[level].length);
      for (const t of [...SENSE[level], ...NONSENSE[level]]) {
        expect(countWords(t), t).toBeGreaterThanOrEqual(min);
        expect(countWords(t), t).toBeLessThanOrEqual(max);
        expect(t).toMatch(/^[A-Z][A-Za-z, ]+\.$/);
      }
    }
  });
});

describe('balancedOrder', () => {
  it('is half yes and half no in every block, with no long runs', () => {
    for (let seed = 0; seed < 50; seed++) {
      const order = balancedOrder(43, seededRng(seed));
      expect(order).toHaveLength(86);
      expect(order.filter(Boolean)).toHaveLength(43);
      for (let i = 0; i + BLOCK <= order.length; i += BLOCK) expect(order.slice(i, i + BLOCK).filter(Boolean)).toHaveLength(BLOCK / 2);
      let run = 0;
      order.forEach((k, i) => {
        run = i > 0 && order[i - 1] === k ? run + 1 : 1;
        expect(run).toBeLessThanOrEqual(MAX_RUN);
      });
    }
  });
});

describe('a round', () => {
  it('never repeats a sentence and labels each one correctly', () => {
    const yes = new Set(Object.values(SENSE).flat());
    for (const length of LENGTHS) {
      const { deck } = createGame({ ...base, length }, seededRng(3));
      expect(deck.length).toBeGreaterThanOrEqual(80);
      expect(new Set(deck.map((s) => s.text)).size).toBe(deck.length);
      expect(deck.every((s) => s.sense === yes.has(s.text))).toBe(true);
    }
  });
  it('comes in a new order each time', () => {
    const first = (seed: number) => createGame(base, seededRng(seed)).deck.slice(0, 5).map((s) => s.text).join();
    expect(first(1)).not.toBe(first(2));
  });
  it('checks answers and is done after the last sentence', () => {
    let s = createGame(base, seededRng(1));
    expect(answer(s, !s.deck[0].sense, 900).answer.correct).toBe(false);
    while (!isDone(s)) {
      const r = answer(s, s.deck[s.answers.length].sense, 812.4);
      expect(r.answer).toMatchObject({ correct: true, rtMs: 812 });
      s = r.state;
    }
    expect(s.answers).toHaveLength(s.deck.length);
  });
});

describe('summarize', () => {
  const a = (text: string, correct: boolean, rtMs: number): Answer => ({ text, sense: true, said: correct, correct, rtMs });
  it('counts words only in sentences answered right', () => {
    expect(summarize([a('Ice is cold.', true, 900), a('Dogs can bark.', false, 200), a('You wash your hands with soap.', true, 1500)], 90)).toEqual({
      answered: 3, correct: 2, wrong: 1, accuracy: 67, perMinute: 1.3, wordsPerMinute: 6, medianRtMs: 1200, bestStreak: 1,
    });
    expect(summarize([], 60)).toMatchObject({ answered: 0, accuracy: 0, wordsPerMinute: 0, medianRtMs: 0 });
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ length: 'huge', durationSec: 10 })).toEqual({ length: 'medium', durationSec: 60 });
    expect(normalizeSettings({ length: 'long', durationSec: '120' })).toEqual({ length: 'long', durationSec: 120 });
    expect(describeSettings(normalizeSettings(null))).toBe('60 s · medium sentences');
  });
});
