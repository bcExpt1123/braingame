import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answerTrial, createTrial, nextFlash, SPOT_XY, summarize } from './engine';
import { CARD_COUNTS, describeSettings, MAX_FLASH_MS, MIN_FLASH_MS, normalizeSettings } from './settings';

describe('createTrial', () => {
  it('places one matching pair among different cards, apart from each other', () => {
    const rng = seededRng(8);
    for (const count of CARD_COUNTS)
      for (let k = 0; k < 100; k++) {
        const t = createTrial(count, 300, rng);
        expect(t.cards).toHaveLength(count);
        const spots = t.cards.map((c) => c.spot);
        expect(spots).toEqual([...spots].sort((a, b) => a - b));
        expect(new Set(spots).size).toBe(count);
        const syms = t.cards.map((c) => c.symbol);
        expect(new Set(syms).size).toBe(count - 1);
        const [a, b] = t.pair;
        expect(a).toBeLessThan(b);
        expect(syms[a]).toBe(syms[b]);
        const gap = Math.abs(spots[a] - spots[b]);
        expect(Math.min(gap, SPOT_XY.length - gap)).toBeGreaterThan(1);
      }
  });
});

describe('staircase and answers', () => {
  it('adapts within the limits', () => {
    expect(nextFlash(500, true)).toBe(425);
    expect(nextFlash(500, false)).toBe(600);
    expect(nextFlash(MIN_FLASH_MS, true)).toBe(MIN_FLASH_MS);
    expect(nextFlash(MAX_FLASH_MS, false)).toBe(MAX_FLASH_MS);
  });
  it('marks answers in either order', () => {
    const t = createTrial(6, 300, seededRng(2));
    const [a, b] = t.pair;
    const other = [0, 1, 2, 3, 4, 5].find((i) => i !== a && i !== b)!;
    expect(answerTrial(t, 1, [b, a]).correct).toBe(true);
    expect(answerTrial(t, 2, [a, other])).toMatchObject({ hits: 1, correct: false });
    const s = summarize([answerTrial(t, 1, [b, a]), answerTrial(t, 2, [a, other])], 360);
    expect(s).toMatchObject({ trials: 2, correct: 1, halfRight: 1, accuracy: 50, finalMs: 360, bestMs: 300, thresholdMs: 300 });
  });
  it('normalizes settings', () => {
    expect(normalizeSettings({ cards: 8, startMs: 150, trials: 30 })).toEqual({ cards: 8, startMs: 150, trials: 30 });
    expect(describeSettings(normalizeSettings({ cards: 3 }))).toBe('6 cards · from 500 ms · 20 trials');
  });
});
