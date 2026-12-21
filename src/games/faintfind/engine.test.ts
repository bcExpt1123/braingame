import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  answer,
  BASE_GREY,
  BIG_STEP,
  buildTrials,
  createGame,
  currentTrial,
  fadeAt,
  isDone,
  levelAt,
  linearToSrgb,
  MAX_CONTRAST,
  MIN_CONTRAST,
  pct,
  rerollTrial,
  SMALL_STEP,
  SPOTS,
  srgbToLinear,
  START_CONTRAST,
  summarize,
  threshold,
  timeout,
  TRIALS_PER_REVERSAL,
  type FaintFindState,
  type Spot,
} from './engine';
import { describeSettings, normalizeSettings } from './settings';

const settings = normalizeSettings({ reversals: 6 });
const wrongSpot = (s: Spot): Spot => SPOTS[(SPOTS.indexOf(s) + 1) % 4];
const right = (st: FaintFindState) => answer(st, currentTrial(st)!.spot, 500).state;
const wrong = (st: FaintFindState) => answer(st, wrongSpot(currentTrial(st)!.spot), 500).state;

describe('settings', () => {
  it('fills defaults and rejects unknown values', () => {
    expect(normalizeSettings(null)).toEqual({ stripe: 'medium', flashMs: 500, reversals: 8 });
    expect(normalizeSettings({ stripe: 'huge', flashMs: 3, reversals: 7 })).toEqual({ stripe: 'medium', flashMs: 500, reversals: 8 });
    expect(normalizeSettings({ stripe: 'fine', flashMs: 250, reversals: 12 })).toEqual({ stripe: 'fine', flashMs: 250, reversals: 12 });
    expect(describeSettings(normalizeSettings({}))).toBe('medium stripes · 500 ms · 8 reversals');
  });
});

describe('buildTrials', () => {
  it('uses each spot once in every block of four', () => {
    const trials = buildTrials(40, seededRng(3));
    expect(trials).toHaveLength(40);
    for (let i = 0; i < 40; i += 4) expect(new Set(trials.slice(i, i + 4).map((t) => t.spot)).size).toBe(4);
    for (const t of trials) {
      expect(t.fixationMs).toBeGreaterThanOrEqual(700);
      expect(t.fixationMs).toBeLessThanOrEqual(1300);
      expect(t.phase).toBeGreaterThanOrEqual(0);
      expect(t.phase).toBeLessThan(1);
    }
  });
  it('makes room for ten trials per reversal', () => {
    expect(createGame(settings, seededRng(1)).trials).toHaveLength(6 * TRIALS_PER_REVERSAL);
  });
});

describe('staircase', () => {
  it('steps down after two right answers in a row, not after one', () => {
    let s = createGame(settings, seededRng(1));
    s = right(s);
    expect(s.contrast).toBe(START_CONTRAST);
    s = right(s);
    expect(s.contrast).toBeCloseTo(START_CONTRAST / BIG_STEP, 1);
    expect(s.lastDir).toBe(-1);
  });
  it('steps up after each miss and resets the streak', () => {
    let s = createGame(settings, seededRng(1));
    s = right(s);
    s = wrong(s);
    expect(s.contrast).toBeCloseTo(START_CONTRAST * BIG_STEP, 1);
    expect(s.streak).toBe(0);
    s = right(s);
    expect(s.contrast).toBeCloseTo(START_CONTRAST * BIG_STEP, 1);
  });
  it('counts a timeout as a miss', () => {
    const r = timeout(createGame(settings, seededRng(1)));
    expect(r.record.result).toBe('timeout');
    expect(r.record.rtMs).toBeNull();
    expect(r.state.contrast).toBeCloseTo(START_CONTRAST * BIG_STEP, 1);
  });
  it('marks reversals and uses small steps after the second', () => {
    let s = createGame(settings, seededRng(1));
    s = right(right(s)); // down
    s = wrong(s); // up: reversal 1
    expect(s.reversals).toHaveLength(1);
    expect(s.records.at(-1)!.reversal).toBe(true);
    s = right(right(s)); // down: reversal 2
    expect(s.reversals).toHaveLength(2);
    const before = s.contrast;
    s = wrong(s); // up: reversal 3, small step
    expect(s.contrast).toBeCloseTo(before * SMALL_STEP, 1);
  });
  it('stays between the limits', () => {
    let s = createGame(settings, seededRng(1));
    for (let i = 0; i < 6; i++) s = wrong(s);
    expect(s.contrast).toBe(MAX_CONTRAST);
    expect(s.reversals).toHaveLength(0);
    let t = createGame(normalizeSettings({ reversals: 12 }), seededRng(1));
    for (let i = 0; i < 60; i++) t = right(t);
    expect(t.contrast).toBe(MIN_CONTRAST);
  });
  it('ends at the set number of reversals', () => {
    let s = createGame(settings, seededRng(5));
    let n = 0;
    while (!isDone(s)) {
      s = n % 3 === 2 ? wrong(s) : right(s);
      n++;
    }
    expect(s.reversals).toHaveLength(6);
    expect(currentTrial(s)).toBeUndefined();
    expect(() => timeout(s)).toThrow();
  });
  it('ends after ten trials per reversal if the staircase never turns', () => {
    let s = createGame(settings, seededRng(5));
    while (!isDone(s)) s = right(s);
    expect(s.records).toHaveLength(60);
  });
  it('rerolls the current trial but keeps its spot', () => {
    const s = createGame(settings, seededRng(2));
    const r = rerollTrial(s, seededRng(9));
    expect(r.trials[0].spot).toBe(s.trials[0].spot);
    expect(r.trials[0]).not.toEqual(s.trials[0]);
    expect(r.trials[1]).toBe(s.trials[1]);
  });
});

describe('threshold', () => {
  it('is null before any answer and the last contrasts with no reversal', () => {
    let s = createGame(settings, seededRng(1));
    expect(threshold(s)).toBeNull();
    s = right(s);
    expect(threshold(s)).toBe(START_CONTRAST);
  });
  it('is the geometric mean of the reversals after the first two', () => {
    const s = { ...createGame(settings), reversals: [40, 10, 4, 1, 4, 1] };
    expect(threshold(s)).toBe(2);
    expect(threshold({ ...s, reversals: [8, 2] })).toBe(4);
  });
  it('summarizes accuracy and the faintest right answer', () => {
    let s = createGame(settings, seededRng(1));
    s = right(right(s));
    s = wrong(s);
    const sum = summarize(s);
    expect(sum.trials).toBe(3);
    expect(sum.correct).toBe(2);
    expect(sum.accuracy).toBe(67);
    expect(sum.faintestPct).toBe(START_CONTRAST);
    expect(sum.reversals).toBe(1); // down, then up
  });
});

describe('drawing', () => {
  it('round-trips sRGB and keeps the field grey where the patch is flat', () => {
    for (const v of [0, 0.02, 0.3, 0.588, 1]) expect(linearToSrgb(srgbToLinear(v))).toBeCloseTo(v, 6);
    expect(levelAt(30, 0)).toBeCloseTo(BASE_GREY, 6);
  });
  it('makes peaks and troughs whose luminance contrast is the one asked for', () => {
    for (const c of [0.5, 5, 50]) {
      const hi = srgbToLinear(levelAt(c, 1) / 255);
      const lo = srgbToLinear(levelAt(c, -1) / 255);
      expect(((hi - lo) / (hi + lo)) * 100).toBeCloseTo(c, 6);
    }
  });
  it('fades in and out smoothly within the flash time', () => {
    expect(fadeAt(0, 500)).toBe(0);
    expect(fadeAt(500, 500)).toBe(0);
    expect(fadeAt(250, 500)).toBe(1);
    expect(fadeAt(60, 500)).toBeCloseTo(0.5, 6);
    expect(fadeAt(30, 500)).toBeLessThan(fadeAt(60, 500));
    expect(fadeAt(125 / 2, 250)).toBeCloseTo(1, 6);
  });
  it('formats contrast', () => {
    expect(pct(0.25)).toBe('0.25%');
    expect(pct(2.4)).toBe('2.4%');
    expect(pct(25)).toBe('25%');
  });
});
