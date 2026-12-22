import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answerTrial, createTrial, distractorSpots, nextFlash, SPOTS, summarize, SYMBOLS, type Answer } from './engine';
import { describeSettings, MAX_FLASH_MS, MIN_FLASH_MS, normalizeSettings } from './settings';

describe('trials', () => {
  it('uses every symbol and spot, and never the same spot twice in a row', () => {
    const rng = seededRng(3);
    let prev = createTrial(200, null, rng);
    const spots = new Set<number>();
    const symbols = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const t = createTrial(200, prev, rng);
      expect(t.spot).not.toBe(prev.spot);
      expect(t.spot).toBeGreaterThanOrEqual(0);
      expect(t.spot).toBeLessThan(SPOTS);
      spots.add(t.spot);
      symbols.add(t.symbol);
      prev = t;
    }
    expect(spots.size).toBe(SPOTS);
    expect(symbols.size).toBe(SYMBOLS.length);
  });
  it('needs both answers right', () => {
    const t = { symbol: 'square' as const, spot: 3, flashMs: 150 };
    expect(answerTrial(t, 1, 'square', 3).correct).toBe(true);
    expect(answerTrial(t, 1, 'circle', 3)).toMatchObject({ correct: false, symbolRight: false, spotRight: true });
    expect(answerTrial(t, 1, 'square', 4)).toMatchObject({ correct: false, symbolRight: true, spotRight: false });
  });
  it('places 23 distractors, none on the target', () => {
    const d = distractorSpots(5);
    expect(d).toHaveLength(23);
    expect(d.some((p) => p.ring === 2 && p.spot === 5)).toBe(false);
  });
});

describe('staircase', () => {
  const adaptive = normalizeSettings({ mode: 'adaptive' });
  it('shortens after a right trial and lengthens after a miss, within limits', () => {
    expect(nextFlash(adaptive, 200, true)).toBe(170);
    expect(nextFlash(adaptive, 200, false)).toBe(250);
    expect(nextFlash(adaptive, MIN_FLASH_MS, true)).toBe(MIN_FLASH_MS);
    expect(nextFlash(adaptive, MAX_FLASH_MS, false)).toBe(MAX_FLASH_MS);
  });
  it('stays put in fixed mode', () => {
    expect(nextFlash({ mode: 'fixed' }, 150, true)).toBe(150);
    expect(nextFlash({ mode: 'fixed' }, 150, false)).toBe(150);
  });
});

describe('summarize', () => {
  it('reports accuracy, best and settled flash times', () => {
    const a = (flashMs: number, correct: boolean): Answer => ({
      symbol: 'circle', spot: 0, flashMs, n: 1, saidSymbol: 'circle', saidSpot: correct ? 0 : 1, symbolRight: true, spotRight: correct, correct,
    });
    expect(summarize([a(250, true), a(212, true), a(180, false), a(225, true)], 191)).toEqual({
      trials: 4, correct: 3, symbolRight: 4, spotRight: 3, accuracy: 75, finalMs: 191, bestMs: 212, thresholdMs: 219,
    });
    expect(summarize([], 250)).toMatchObject({ bestMs: 0, accuracy: 0 });
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ mode: 'fixed', flashMs: 33, distractors: 'yes', trials: '40' })).toEqual({ mode: 'fixed', flashMs: 250, distractors: false, trials: 40 });
    expect(describeSettings(normalizeSettings(null))).toBe('adaptive from 250 ms · no distractors · 20 trials');
  });
});
