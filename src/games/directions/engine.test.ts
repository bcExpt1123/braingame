import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  DX,
  DY,
  MAX_BLOCKS,
  answer,
  blocksApart,
  createGame,
  currentRoute,
  isDone,
  makeRoute,
  rerollRoute,
  room,
  samePoint,
  stepText,
  summarize,
  turnHeading,
  type Heading,
  type Point,
  type Route,
} from './engine';
import { normalizeSettings } from './settings';

/** Walks a route's directions from its start, the way a player should. */
function walk(route: Route): Point[] {
  let p = route.start;
  let h = route.facing;
  return route.steps.map((s) => {
    h = turnHeading(h, s.turn);
    p = { x: p.x + DX[h] * s.blocks, y: p.y + DY[h] * s.blocks };
    return p;
  });
}

describe('turns', () => {
  it('turns relative to the way you face', () => {
    expect(turnHeading(0, 'left')).toBe(3);
    expect(turnHeading(0, 'right')).toBe(1);
    expect(turnHeading(3, 'right')).toBe(0);
    expect(turnHeading(2, 'left')).toBe(1);
    expect(turnHeading(1, 'around')).toBe(3);
    expect(turnHeading(2, 'straight')).toBe(2);
  });
  it('measures the room ahead', () => {
    const p = { x: 1, y: 3 };
    expect([0, 1, 2, 3].map((h) => room(p, h as Heading, 5))).toEqual([3, 3, 1, 1]);
  });
});

describe('makeRoute', () => {
  it('stays on the map, follows its own directions, never repeats straight or around, and never ends at the start', () => {
    const rng = seededRng(7);
    for (const size of [5, 6, 7]) {
      for (let steps = 3; steps <= 10; steps++) {
        for (let i = 0; i < 40; i++) {
          const r = makeRoute(size, steps, rng);
          expect(r.steps).toHaveLength(steps);
          const stops = walk(r);
          expect(stops).toEqual(r.stops);
          expect(r.end).toEqual(stops.at(-1));
          for (const p of [r.start, ...stops]) {
            expect(p.x).toBeGreaterThanOrEqual(0);
            expect(p.y).toBeGreaterThanOrEqual(0);
            expect(p.x).toBeLessThan(size);
            expect(p.y).toBeLessThan(size);
          }
          expect(samePoint(r.start, r.end)).toBe(false);
          for (const [j, s] of r.steps.entries()) {
            expect(s.blocks).toBeGreaterThanOrEqual(1);
            expect(s.blocks).toBeLessThanOrEqual(MAX_BLOCKS);
            if (j > 0 && (s.turn === 'straight' || s.turn === 'around')) expect(r.steps[j - 1].turn).not.toBe(s.turn);
          }
        }
      }
    }
  });
  it('mostly turns left or right', () => {
    const rng = seededRng(2);
    const turns = Array.from({ length: 300 }, () => makeRoute(6, 6, rng)).flatMap((r) => r.steps.map((s) => s.turn));
    const share = (t: string) => turns.filter((x) => x === t).length / turns.length;
    expect(share('left') + share('right')).toBeGreaterThan(0.6);
    expect(share('around')).toBeLessThan(0.15);
    expect(share('around')).toBeGreaterThan(0);
  });
});

describe('stepText', () => {
  it('reads naturally', () => {
    expect(stepText({ turn: 'left', blocks: 2 })).toBe('Turn left, go 2 blocks');
    expect(stepText({ turn: 'right', blocks: 1 })).toBe('Turn right, go 1 block');
    expect(stepText({ turn: 'straight', blocks: 3 })).toBe('Go straight 3 blocks');
    expect(stepText({ turn: 'around', blocks: 1 })).toBe('Turn around, go 1 block');
  });
});

describe('answers', () => {
  const settings = normalizeSettings({ routes: 5, steps: 4, grid: 5 });
  it('marks the right crossing and measures misses in blocks', () => {
    let s = createGame(settings, seededRng(4));
    expect(s.routes).toHaveLength(5);
    const end = currentRoute(s)!.end;
    let r = answer(s, end, 3200);
    expect(r.answer).toMatchObject({ correct: true, off: 0, steps: 4, timeMs: 3200 });
    s = r.state;
    const end2 = currentRoute(s)!.end;
    const wrong = { x: end2.x === 0 ? 2 : 0, y: end2.y };
    r = answer(s, wrong, 1000);
    expect(r.answer).toMatchObject({ correct: false, off: blocksApart(wrong, end2) });
    s = r.state;
    for (let i = 0; i < 3; i++) s = answer(s, currentRoute(s)!.end, 2000).state;
    expect(isDone(s)).toBe(true);
    expect(answer(s, { x: 0, y: 0 }, 1).done).toBe(true);
    expect(summarize(s.answers)).toEqual({
      answered: 5,
      correct: 4,
      accuracy: 80,
      meanOff: blocksApart(wrong, end2),
      meanTimeMs: 2040,
      stepsCorrect: 16,
    });
  });
  it('swaps in a new route for the current one only', () => {
    const s = answer(createGame(settings, seededRng(1)), { x: 0, y: 0 }, 1).state;
    const next = rerollRoute(s, settings, seededRng(99));
    expect(next.routes[0]).toBe(s.routes[0]);
    expect(next.routes[1]).not.toEqual(s.routes[1]);
    expect(next.routes.slice(2)).toEqual(s.routes.slice(2));
  });
  it('summarizes nothing', () => {
    expect(summarize([])).toEqual({ answered: 0, correct: 0, accuracy: 0, meanOff: 0, meanTimeMs: 0, stepsCorrect: 0 });
  });
});
