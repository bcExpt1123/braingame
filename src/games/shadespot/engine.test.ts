import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { deltaE, inGamut, oklchToLinearSrgb, toRgb8 } from './color';
import {
  createGame,
  deltaText,
  gridSize,
  HIT_FACTOR,
  makeGrid,
  MAX_DELTA,
  MIN_DELTA,
  MISS_FACTOR,
  pickColors,
  pointsFor,
  START_DELTA,
  summarize,
  tap,
  type ShadeSpotState,
} from './engine';
import { ALL_TYPES, describeSettings, normalizeSettings, typesOf } from './settings';

const rng = seededRng(7);
const hit = (s: ShadeSpotState) => tap(s, s.grid.oddIndex, 1000, rng).state;
const miss = (s: ShadeSpotState) => tap(s, (s.grid.oddIndex + 1) % (s.grid.n * s.grid.n), 500, rng).state;

describe('settings', () => {
  it('fills defaults and rejects unknown values', () => {
    expect(normalizeSettings(undefined)).toEqual({ type: 'mixed', durationSec: 60, lightnessOnly: false });
    expect(normalizeSettings({ type: 'chroma', durationSec: 45, lightnessOnly: 'yes' })).toEqual({ type: 'mixed', durationSec: 60, lightnessOnly: false });
    expect(normalizeSettings({ type: 'hue', durationSec: 90, lightnessOnly: true })).toEqual({ type: 'hue', durationSec: 90, lightnessOnly: true });
  });
  it('uses only lightness in the color-vision friendly mode', () => {
    expect(typesOf(normalizeSettings({ type: 'mixed' }))).toEqual(ALL_TYPES);
    expect(typesOf(normalizeSettings({ type: 'hue' }))).toEqual(['hue']);
    expect(typesOf(normalizeSettings({ type: 'hue', lightnessOnly: true }))).toEqual(['lightness']);
    expect(describeSettings(normalizeSettings({ lightnessOnly: true, durationSec: 30 }))).toBe('lightness only (color-vision friendly) · 30 s');
  });
});

describe('color', () => {
  it('maps OKLCH white, black and grey to sRGB', () => {
    expect(toRgb8({ l: 1, c: 0, h: 0 })).toEqual([255, 255, 255]);
    expect(toRgb8({ l: 0, c: 0, h: 0 })).toEqual([0, 0, 0]);
    const [r, g, b] = toRgb8({ l: 0.6, c: 0, h: 123 });
    expect(r).toBe(g);
    expect(g).toBe(b);
    for (const v of oklchToLinearSrgb({ l: 0.5, c: 0, h: 0 })) expect(v).toBeCloseTo(0.125, 3);
  });
  it('knows the sRGB gamut', () => {
    expect(inGamut({ l: 0.7, c: 0.1, h: 200 })).toBe(true);
    expect(inGamut({ l: 0.9, c: 0.35, h: 140 })).toBe(false);
  });
  it('measures ΔE across hue as a chord', () => {
    expect(deltaE({ l: 0.5, c: 0.1, h: 0 }, { l: 0.5, c: 0.1, h: 180 })).toBeCloseTo(0.2, 6);
    expect(deltaE({ l: 0.5, c: 0.1, h: 10 }, { l: 0.6, c: 0.1, h: 10 })).toBeCloseTo(0.1, 6);
  });
});

describe('pickColors', () => {
  it('makes pairs the asked difference apart, along one axis, in gamut and visibly different', () => {
    const r = seededRng(11);
    for (const type of ALL_TYPES) {
      for (const delta of [MAX_DELTA, START_DELTA, 3, 1, MIN_DELTA]) {
        for (let i = 0; i < 30; i++) {
          const p = pickColors(type, delta, r);
          expect(deltaE(p.baseLch, p.oddLch) * 100).toBeCloseTo(delta, 6);
          expect(inGamut(p.baseLch) && inGamut(p.oddLch)).toBe(true);
          expect(p.base).not.toEqual(p.odd);
          if (type === 'lightness') expect([p.baseLch.c, p.baseLch.h]).toEqual([p.oddLch.c, p.oddLch.h]);
          if (type === 'saturation') expect([p.baseLch.l, p.baseLch.h]).toEqual([p.oddLch.l, p.oddLch.h]);
          if (type === 'hue') expect([p.baseLch.l, p.baseLch.c]).toEqual([p.oddLch.l, p.oddLch.c]);
        }
      }
    }
  });
  it('puts the odd tile inside the grid', () => {
    const g = makeGrid('hue', 5, 6, seededRng(3));
    expect(g.n).toBe(6);
    expect(g.oddIndex).toBeGreaterThanOrEqual(0);
    expect(g.oddIndex).toBeLessThan(36);
  });
});

describe('game', () => {
  it('starts every kind at the same Δ on a 3×3 grid', () => {
    const s = createGame(normalizeSettings({ type: 'saturation' }), seededRng(1));
    expect(s.grid.n).toBe(3);
    expect(s.grid.type).toBe('saturation');
    expect(s.grid.delta).toBe(START_DELTA);
  });
  it('grows the grid every 4 tiles found, up to 8×8', () => {
    expect([0, 3, 4, 8, 19, 20, 40].map(gridSize)).toEqual([3, 3, 4, 5, 7, 8, 8]);
    let s = createGame(normalizeSettings({ type: 'lightness' }), seededRng(1));
    for (let i = 0; i < 4; i++) s = hit(s);
    expect(s.grid.n).toBe(4);
  });
  it('shrinks Δ after a first-tap find and grows it after a find with wrong taps, per kind', () => {
    let s = createGame(normalizeSettings({ type: 'hue' }), seededRng(1));
    s = hit(s);
    expect(s.delta.hue).toBeCloseTo(START_DELTA * HIT_FACTOR, 2);
    expect(s.delta.lightness).toBe(START_DELTA);
    const before = s.delta.hue;
    s = miss(s);
    expect(s.wrongInGrid).toBe(1);
    expect(s.wrong).toEqual(['hue']);
    const r = tap(s, s.grid.oddIndex, 2000, rng);
    expect(r.outcome).toBe('found');
    expect(r.record!.wrongTaps).toBe(1);
    expect(r.state.delta.hue).toBeCloseTo(before * MISS_FACTOR, 2);
    expect(r.state.wrongInGrid).toBe(0);
  });
  it('keeps Δ between the limits', () => {
    let s = createGame(normalizeSettings({ type: 'lightness' }), seededRng(1));
    for (let i = 0; i < 40; i++) s = hit(s);
    expect(s.delta.lightness).toBe(MIN_DELTA);
    for (let i = 0; i < 30; i++) s = hit(miss(s));
    expect(s.delta.lightness).toBe(MAX_DELTA);
  });
  it('ignores taps off the grid', () => {
    const s = createGame(normalizeSettings({}), seededRng(1));
    expect(tap(s, -1, 0).outcome).toBe('ignored');
    expect(tap(s, 9, 0).outcome).toBe('ignored');
    expect(tap(s, 1.5, 0).outcome).toBe('ignored');
  });
});

describe('points and summary', () => {
  it('scores more for smaller differences', () => {
    expect(pointsFor(16)).toBe(10);
    expect(pointsFor(12)).toBe(18);
    expect(pointsFor(4)).toBe(50);
    expect(pointsFor(1)).toBe(90);
    expect(pointsFor(0.4)).toBeGreaterThan(pointsFor(1));
  });
  it('reports the smallest first-tap Δ per kind and the hardest kind', () => {
    let s = createGame(normalizeSettings({ type: 'mixed' }), seededRng(4));
    for (let i = 0; i < 30; i++) s = i % 5 === 4 ? hit(miss(s)) : hit(s);
    const sum = summarize(s);
    expect(sum.found).toBe(30);
    expect(sum.wrongTaps).toBe(6);
    expect(sum.firstTap).toBe(24);
    expect(sum.points).toBe(s.found.reduce((a, r) => a + r.points, 0));
    for (const t of ALL_TYPES) {
      const v = sum.byType[t]!;
      const firsts = s.found.filter((r) => r.type === t && r.wrongTaps === 0).map((r) => r.delta);
      expect(v.finest).toBe(Math.min(...firsts));
      expect(v.final).toBe(s.delta[t]);
    }
    const worst = ALL_TYPES.reduce((a, b) => (s.delta[b] > s.delta[a] ? b : a));
    expect(sum.hardest).toBe(worst);
  });
  it('names no hardest kind when only one is played', () => {
    let s = createGame(normalizeSettings({ lightnessOnly: true }), seededRng(4));
    s = hit(s);
    const sum = summarize(s);
    expect(Object.keys(sum.byType)).toEqual(['lightness']);
    expect(sum.hardest).toBeNull();
  });
  it('formats Δ', () => {
    expect(deltaText(12)).toBe('Δ12');
    expect(deltaText(3.84)).toBe('Δ3.8');
    expect(deltaText(0.4)).toBe('Δ0.4');
  });
});
