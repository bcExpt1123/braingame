import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  CENTER,
  centerShare,
  createGame,
  FIRST_LIGHT_MS,
  LIGHT_GAP_MS,
  LIGHT_WINDOW_MS,
  makeCenter,
  makeLights,
  MIN_ANGLE_STEP,
  MIN_RT_MS,
  pressCenter,
  pressLight,
  resolve,
  speedBonus,
  summarize,
  visibleLights,
  activeChange,
  type EwState,
  type Light,
  type CenterChange,
} from './engine';
import { DEFAULT_SETTINGS } from './settings';

const light = (id: number, atMs: number): Light => ({ id, atMs, angle: 0, x: 0, y: -60, status: 'pending', rtMs: null });
const change = (id: number, atMs: number, kind: 'go' | 'lure' = 'go'): CenterChange => ({ id, atMs, kind, status: 'pending', rtMs: null });
const game = (lights: Light[], center: CenterChange[] = []): EwState => ({ durationMs: 60000, windowMs: 1000, lights, center, lightFalse: 0, centerFalse: 0 });

describe('light schedule', () => {
  it('spaces lights irregularly, turns them round and ends in time to answer', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const ls = makeLights(90000, 'far', seededRng(seed));
      expect(ls.length).toBeGreaterThan(10);
      expect(ls[0].atMs).toBeGreaterThanOrEqual(FIRST_LIGHT_MS);
      expect(ls[ls.length - 1].atMs + LIGHT_WINDOW_MS).toBeLessThanOrEqual(90000);
      for (let i = 1; i < ls.length; i++) {
        const gap = ls[i].atMs - ls[i - 1].atMs;
        expect(gap).toBeGreaterThanOrEqual(LIGHT_GAP_MS[0] - 1);
        expect(gap).toBeLessThanOrEqual(LIGHT_GAP_MS[1] + 1);
        const turn = Math.abs(ls[i].angle - ls[i - 1].angle);
        expect(Math.min(turn, 360 - turn)).toBeGreaterThanOrEqual(MIN_ANGLE_STEP - 1);
      }
    }
  });
  it('is not a fixed rhythm', () => {
    const gaps = new Set(makeLights(120000, 'middle', seededRng(3)).slice(1).map((l, i, a) => (i ? l.atMs - a[i - 1].atMs : 0)));
    expect(gaps.size).toBeGreaterThan(10);
  });
  it('puts far lights further out than near ones', () => {
    const r = (l: Light) => Math.hypot(l.x / 160, l.y / 100);
    expect(r(makeLights(60000, 'far', seededRng(1))[0])).toBeGreaterThan(r(makeLights(60000, 'near', seededRng(1))[0]));
  });
});

describe('middle task schedule', () => {
  it('has lures only on hard, never two in a row, and closes before the end', () => {
    expect(makeCenter(90000, 'normal', seededRng(1)).every((c) => c.kind === 'go')).toBe(true);
    const hard = makeCenter(120000, 'hard', seededRng(2));
    expect(hard.some((c) => c.kind === 'lure')).toBe(true);
    for (let i = 1; i < hard.length; i++) {
      expect(hard[i].kind === 'lure' && hard[i - 1].kind === 'lure').toBe(false);
      expect(hard[i].atMs - hard[i - 1].atMs).toBeGreaterThanOrEqual(CENTER.hard.windowMs + CENTER.hard.gapMs[0] - 1);
    }
    expect(hard[hard.length - 1].atMs + CENTER.hard.windowMs).toBeLessThanOrEqual(120000);
  });
  it('builds a game from settings', () => {
    const g = createGame(DEFAULT_SETTINGS, seededRng(9));
    expect(g.durationMs).toBe(90000);
    expect(g.windowMs).toBe(CENTER.normal.windowMs);
  });
});

describe('matching light presses', () => {
  it('matches a press inside the window and records the reaction time', () => {
    const r = pressLight(game([light(0, 5000)]), 5450);
    expect(r.result.kind).toBe('seen');
    expect(r.state.lights[0]).toMatchObject({ status: 'seen', rtMs: 450 });
  });
  it('counts presses before a light, too soon after it, after its window, or twice as false alarms', () => {
    let s = game([light(0, 5000)]);
    s = pressLight(s, 4000).state;
    s = pressLight(s, 5000 + MIN_RT_MS - 1).state;
    expect(s.lightFalse).toBe(2);
    s = pressLight(s, 5500).state;
    s = pressLight(s, 5600).state;
    expect(s.lightFalse).toBe(3);
    expect(pressLight(game([light(0, 5000)]), 5000 + LIGHT_WINDOW_MS + 1).result.kind).toBe('false');
  });
  it('gives a press to the earliest open light when windows overlap', () => {
    const s = pressLight(game([light(0, 5000), light(1, 5800)]), 6000).state;
    expect(s.lights.map((l) => l.status)).toEqual(['seen', 'pending']);
  });
  it('shows a light only while it is on', () => {
    const s = game([light(0, 5000)]);
    expect(visibleLights(s, 4999)).toHaveLength(0);
    expect(visibleLights(s, 5500)).toHaveLength(1);
    expect(visibleLights(s, 6000)).toHaveLength(0);
  });
});

describe('middle presses and resolving', () => {
  it('scores hits, lure presses and stray presses', () => {
    let s = game([], [change(0, 2000), change(1, 5000, 'lure'), change(2, 8000)]);
    s = pressCenter(s, 2400).state;
    s = pressCenter(s, 3500).state; // nothing showing
    s = pressCenter(s, 5300).state; // purple: should have held
    expect(s.center.map((c) => c.status)).toEqual(['hit', 'pressed', 'pending']);
    expect(s.centerFalse).toBe(1);
    expect(activeChange(s, 8500)?.id).toBe(2);
  });
  it('closes missed lights, lapses and withheld lures once their window passes', () => {
    const s0 = game([light(0, 1000), light(1, 9000)], [change(0, 2000), change(1, 4000, 'lure')]);
    const { state, events } = resolve(s0, 6000);
    expect(events.map((e) => e.kind).sort()).toEqual(['lapse', 'missed', 'withheld']);
    expect(state.lights[1].status).toBe('pending');
    expect(resolve(state, 6000).state).toBe(state);
  });
  it('works out the middle-task share with stray presses counted against it', () => {
    let s = game([], [change(0, 1000), change(1, 3000, 'lure'), change(2, 5000)]);
    expect(centerShare(s)).toBe(1);
    s = pressCenter(s, 1300).state;
    s = pressCenter(s, 2500).state;
    s = resolve(s, 7000).state; // lure withheld, last go missed
    expect(centerShare(s)).toBeCloseTo(2 / 4);
  });
});

describe('summary', () => {
  it('gives full speed bonus when fast and none at the end of the window', () => {
    expect(speedBonus(300)).toBe(10);
    expect(speedBonus(LIGHT_WINDOW_MS)).toBe(0);
    expect(speedBonus(950)).toBe(5);
  });
  it('sums the run', () => {
    let s = game([light(0, 1000), light(1, 4000), light(2, 8000)], [change(0, 2000)]);
    s = pressLight(s, 1300).state;
    s = pressLight(s, 4900).state;
    s = pressLight(s, 6000).state;
    s = pressCenter(s, 2400).state;
    s = resolve(s, 60000).state;
    expect(summarize(s)).toMatchObject({ lights: 3, seen: 2, missed: 1, falseAlarms: 1, medianRtMs: 600, centerShare: 1, centerHits: 1, centerChanges: 1, speedPoints: 10 + speedBonus(900) });
  });
});
