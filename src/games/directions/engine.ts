import { mean, round } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import type { DirectionsSettings } from './settings';

/** A street crossing, in grid units: x to the right, y down. */
export interface Point {
  x: number;
  y: number;
}

/** Heading on screen: 0 up, 1 right, 2 down, 3 left. */
export type Heading = 0 | 1 | 2 | 3;
export type Turn = 'straight' | 'left' | 'right' | 'around';

export const DX = [0, 1, 0, -1] as const;
export const DY = [-1, 0, 1, 0] as const;
export const HEADING_NAMES = ['up', 'right', 'down', 'left'] as const;

/** The longest single move, in blocks: longer ones are hard to count and leave too little room to turn. */
export const MAX_BLOCKS = 3;

/** How likely each turn is to be picked, where it fits. */
const TURN_WEIGHTS: Record<Turn, number> = { left: 4, right: 4, straight: 2, around: 1 };
const TURNS = Object.keys(TURN_WEIGHTS) as Turn[];

export interface Step {
  turn: Turn;
  blocks: number;
}

export interface Route {
  start: Point;
  facing: Heading;
  steps: Step[];
  /** The crossing reached after each step (the last one is the end). */
  stops: Point[];
  end: Point;
}

export interface RouteAnswer {
  picked: Point;
  end: Point;
  correct: boolean;
  /** Blocks between the picked crossing and the right one (walking along streets). */
  off: number;
  steps: number;
  /** From when the map was shown for the answer, ms. */
  timeMs: number;
}

export interface DirectionsState {
  routes: Route[];
  answers: RouteAnswer[];
}

export function turnHeading(h: Heading, turn: Turn): Heading {
  const by = { straight: 0, right: 1, around: 2, left: 3 }[turn];
  return ((h + by) % 4) as Heading;
}

/** Blocks free ahead of `p` going `h` on a `size`×`size` map. */
export function room(p: Point, h: Heading, size: number): number {
  if (h === 0) return p.y;
  if (h === 1) return size - 1 - p.x;
  if (h === 2) return size - 1 - p.y;
  return p.x;
}

export const samePoint = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
export const blocksApart = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

function pickWeighted<T>(items: readonly { item: T; weight: number }[], rng: Rng): T {
  const total = items.reduce((s, i) => s + i.weight, 0);
  let r = rng() * total;
  for (const i of items) {
    r -= i.weight;
    if (r < 0) return i.item;
  }
  return items[items.length - 1].item;
}

/**
 * A random route of `steps` directions that stays on a `size`×`size` map. "Go straight" never follows
 * another "go straight" (the two would just be one longer move), "turn around" never follows another
 * (it would only walk back and forth), and the route never ends where it started.
 */
export function makeRoute(size: number, steps: number, rng: Rng = Math.random): Route {
  for (let attempt = 0; ; attempt++) {
    const start = { x: randomInt(size, rng), y: randomInt(size, rng) };
    const facing = randomInt(4, rng) as Heading;
    let pos = start;
    let heading = facing;
    const out: Step[] = [];
    const stops: Point[] = [];
    for (let i = 0; i < steps; i++) {
      const prev = out.at(-1)?.turn;
      const options = TURNS.filter((t) => !((t === 'straight' || t === 'around') && prev === t))
        .map((t) => ({ item: t, weight: TURN_WEIGHTS[t], free: room(pos, turnHeading(heading, t), size) }))
        .filter((o) => o.free >= 1);
      const turn = pickWeighted(options, rng);
      heading = turnHeading(heading, turn);
      const blocks = 1 + randomInt(Math.min(MAX_BLOCKS, room(pos, heading, size)), rng);
      pos = { x: pos.x + DX[heading] * blocks, y: pos.y + DY[heading] * blocks };
      out.push({ turn, blocks });
      stops.push(pos);
    }
    if (samePoint(pos, start) && attempt < 100) continue;
    return { start, facing, steps: out, stops, end: pos };
  }
}

/** Plain words for a step, e.g. "Turn left, go 2 blocks". */
export function stepText(step: Step): string {
  const go = `${step.blocks} block${step.blocks === 1 ? '' : 's'}`;
  switch (step.turn) {
    case 'straight':
      return `Go straight ${go}`;
    case 'around':
      return `Turn around, go ${go}`;
    default:
      return `Turn ${step.turn}, go ${go}`;
  }
}

export function createGame(settings: DirectionsSettings, rng: Rng = Math.random): DirectionsState {
  return {
    routes: Array.from({ length: settings.routes }, () => makeRoute(settings.grid, settings.steps, rng)),
    answers: [],
  };
}

export function currentRoute(state: DirectionsState): Route | undefined {
  return state.routes[state.answers.length];
}

export function isDone(state: DirectionsState): boolean {
  return state.answers.length >= state.routes.length;
}

/** Records the crossing picked for the current route. */
export function answer(
  state: DirectionsState,
  picked: Point,
  timeMs: number,
): { state: DirectionsState; answer?: RouteAnswer; done: boolean } {
  const route = currentRoute(state);
  if (!route) return { state, done: true };
  const a: RouteAnswer = {
    picked,
    end: route.end,
    correct: samePoint(picked, route.end),
    off: blocksApart(picked, route.end),
    steps: route.steps.length,
    timeMs: Math.max(0, Math.round(timeMs)),
  };
  const next = { ...state, answers: [...state.answers, a] };
  return { state: next, answer: a, done: isDone(next) };
}

/** Replaces the current route with a new one, e.g. after a pause (its directions may have been seen). */
export function rerollRoute(state: DirectionsState, settings: DirectionsSettings, rng: Rng = Math.random): DirectionsState {
  const i = state.answers.length;
  if (i >= state.routes.length) return state;
  const routes = state.routes.slice();
  routes[i] = makeRoute(settings.grid, settings.steps, rng);
  return { ...state, routes };
}

export interface DirectionsSummary {
  answered: number;
  correct: number;
  /** Percent of routes ended on the right crossing. */
  accuracy: number;
  /** Average distance from the right crossing on missed routes, blocks (0 when none were missed). */
  meanOff: number;
  /** Average time to pick a crossing, ms. */
  meanTimeMs: number;
  /** Directions followed on routes ended correctly. */
  stepsCorrect: number;
}

export function summarize(answers: readonly RouteAnswer[]): DirectionsSummary {
  const correct = answers.filter((a) => a.correct);
  const missed = answers.filter((a) => !a.correct);
  return {
    answered: answers.length,
    correct: correct.length,
    accuracy: answers.length ? round((correct.length / answers.length) * 100) : 0,
    meanOff: missed.length ? round(mean(missed.map((a) => a.off)), 1) : 0,
    meanTimeMs: answers.length ? Math.round(mean(answers.map((a) => a.timeMs))) : 0,
    stepsCorrect: correct.reduce((s, a) => s + a.steps, 0),
  };
}
