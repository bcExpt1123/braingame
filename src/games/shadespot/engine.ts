import { median } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import { inGamut, toRgb8, type Oklch, type Rgb8 } from './color';
import { typesOf, type DiffType, type ShadeSpotSettings } from './settings';

/*
 * A grid of tiles in one color, with one tile slightly off in hue, lightness or saturation. Tap it
 * before time runs out. The size of the difference is measured as ΔE in OKLab × 100 ("Δ"), so the
 * three kinds can be compared: about 2 is the smallest difference most people can see side by side.
 * Each kind keeps its own Δ: smaller after a tile found on the first tap, bigger after one that took
 * wrong taps. The grid grows by one row and column every few tiles found.
 */

/** Δ limits and start (ΔE × 100). */
export const START_DELTA = 12;
export const MIN_DELTA = 0.4;
export const MAX_DELTA = 16;
/** After a first-tap find Δ is multiplied by HIT_FACTOR; after a find that took wrong taps, by MISS_FACTOR. */
export const HIT_FACTOR = 0.8;
export const MISS_FACTOR = 1.25;

/** Grid side: starts at 3 and grows by 1 every GROW_EVERY tiles found, up to MAX_GRID. */
export const START_GRID = 3;
export const MAX_GRID = 8;
export const GROW_EVERY = 4;

/** Seconds taken off the clock for each wrong tap. */
export const WRONG_PENALTY_MS = 2000;

/** Points for a find: 10, plus 20 for every halving of Δ below 16. */
export const BASE_POINTS = 10;
export const POINTS_PER_HALVING = 20;

export interface Grid {
  type: DiffType;
  /** Δ asked for (ΔE × 100). */
  delta: number;
  /** Side of the grid: n × n tiles. */
  n: number;
  oddIndex: number;
  base: Rgb8;
  odd: Rgb8;
  /** The odd tile is lighter / more vivid / turned up in hue (+1) or the other way (−1). */
  sign: 1 | -1;
}

export interface FoundRecord {
  type: DiffType;
  delta: number;
  n: number;
  /** Grid shown → right tap, ms. */
  rtMs: number;
  wrongTaps: number;
  points: number;
}

export interface ShadeSpotState {
  types: DiffType[];
  /** Current Δ for each kind of difference. */
  delta: Record<DiffType, number>;
  grid: Grid;
  /** Wrong taps on the current grid. */
  wrongInGrid: number;
  found: FoundRecord[];
  /** All wrong taps, with the kind of grid they were on. */
  wrong: DiffType[];
}

export const gridSize = (found: number) => Math.min(MAX_GRID, START_GRID + Math.floor(found / GROW_EVERY));

export function pointsFor(delta: number): number {
  return Math.round(BASE_POINTS + POINTS_PER_HALVING * Math.max(0, Math.log2(MAX_DELTA / delta)));
}

const roundDelta = (d: number) => Math.round(Math.min(MAX_DELTA, Math.max(MIN_DELTA, d)) * 100) / 100;
const between = (lo: number, hi: number, rng: Rng) => lo + rng() * (hi - lo);
const same = (a: Rgb8, b: Rgb8) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

/**
 * Picks a base color and the odd one, `delta` apart in OKLab along the chosen kind, both inside
 * the sRGB gamut and different once rounded to 8 bits.
 */
export function pickColors(type: DiffType, delta: number, rng: Rng = Math.random): { base: Rgb8; odd: Rgb8; sign: 1 | -1; baseLch: Oklch; oddLch: Oklch } {
  const d = delta / 100;
  let last: { base: Rgb8; odd: Rgb8; sign: 1 | -1; baseLch: Oklch; oddLch: Oklch } | null = null;
  for (let attempt = 0; attempt < 400; attempt++) {
    const h = rng() * 360;
    let sign: 1 | -1 = rng() < 0.5 ? 1 : -1;
    let base: Oklch;
    let odd: Oklch;
    if (type === 'lightness') {
      base = { l: between(0.45, 0.8, rng), c: between(0.03, 0.13, rng), h };
      if (base.l + sign * d > 0.95 || base.l + sign * d < 0.25) sign = -sign as 1 | -1;
      odd = { ...base, l: base.l + sign * d };
    } else if (type === 'saturation') {
      base = { l: between(0.55, 0.8, rng), c: between(0.08, 0.15, rng), h };
      if (base.c + sign * d < 0.02) sign = 1;
      odd = { ...base, c: base.c + sign * d };
    } else {
      base = { l: between(0.55, 0.8, rng), c: between(0.1, 0.15, rng), h };
      // The chord between two hues on a circle of radius c: 2c·sin(Δh / 2) = d.
      const dh = (2 * Math.asin(Math.min(1, d / (2 * base.c))) * 180) / Math.PI;
      odd = { ...base, h: (base.h + sign * dh + 360) % 360 };
    }
    const pair = { base: toRgb8(base), odd: toRgb8(odd), sign, baseLch: base, oddLch: odd };
    last = pair;
    if (inGamut(base) && inGamut(odd) && !same(pair.base, pair.odd)) return pair;
  }
  return last!;
}

export function makeGrid(type: DiffType, delta: number, n: number, rng: Rng = Math.random): Grid {
  const { base, odd, sign } = pickColors(type, delta, rng);
  return { type, delta, n, oddIndex: randomInt(n * n, rng), base, odd, sign };
}

function nextGrid(types: DiffType[], delta: Record<DiffType, number>, found: number, rng: Rng): Grid {
  const type = types[randomInt(types.length, rng)];
  return makeGrid(type, delta[type], gridSize(found), rng);
}

export function createGame(settings: ShadeSpotSettings, rng: Rng = Math.random): ShadeSpotState {
  const types = typesOf(settings);
  const delta = { hue: START_DELTA, lightness: START_DELTA, saturation: START_DELTA };
  return { types, delta, grid: nextGrid(types, delta, 0, rng), wrongInGrid: 0, found: [], wrong: [] };
}

export type TapOutcome = 'found' | 'wrong' | 'ignored';

/** A tap on tile `index`, `rtMs` after the grid appeared. A wrong tap leaves the grid up. */
export function tap(state: ShadeSpotState, index: number, rtMs: number, rng: Rng = Math.random): { state: ShadeSpotState; outcome: TapOutcome; record?: FoundRecord } {
  const g = state.grid;
  if (!Number.isInteger(index) || index < 0 || index >= g.n * g.n) return { state, outcome: 'ignored' };
  if (index !== g.oddIndex) {
    return { state: { ...state, wrongInGrid: state.wrongInGrid + 1, wrong: [...state.wrong, g.type] }, outcome: 'wrong' };
  }
  const record: FoundRecord = { type: g.type, delta: g.delta, n: g.n, rtMs: Math.max(0, Math.round(rtMs)), wrongTaps: state.wrongInGrid, points: pointsFor(g.delta) };
  const delta = { ...state.delta, [g.type]: roundDelta(g.delta * (state.wrongInGrid === 0 ? HIT_FACTOR : MISS_FACTOR)) };
  const found = [...state.found, record];
  return {
    state: { ...state, delta, found, wrongInGrid: 0, grid: nextGrid(state.types, delta, found.length, rng) },
    outcome: 'found',
    record,
  };
}

export interface TypeSummary {
  found: number;
  wrongTaps: number;
  /** Smallest Δ found on the first tap (null if none). */
  finest: number | null;
  /** Δ this kind ended on: where it settled. */
  final: number;
}

export interface ShadeSpotSummary {
  found: number;
  wrongTaps: number;
  firstTap: number;
  points: number;
  medianRtMs: number;
  byType: Partial<Record<DiffType, TypeSummary>>;
  /** The kind that ended on the biggest Δ, when more than one was played. */
  hardest: DiffType | null;
}

export function summarize(state: ShadeSpotState): ShadeSpotSummary {
  const byType: Partial<Record<DiffType, TypeSummary>> = {};
  for (const type of state.types) {
    const f = state.found.filter((r) => r.type === type);
    const w = state.wrong.filter((t) => t === type).length;
    if (!f.length && !w && state.grid.type !== type) continue;
    const firsts = f.filter((r) => r.wrongTaps === 0).map((r) => r.delta);
    byType[type] = { found: f.length, wrongTaps: w, finest: firsts.length ? Math.min(...firsts) : null, final: state.delta[type] };
  }
  const played = Object.entries(byType).filter(([, s]) => s!.found > 0) as [DiffType, TypeSummary][];
  const hardest = played.length > 1 ? played.reduce((a, b) => (b[1].final > a[1].final ? b : a))[0] : null;
  return {
    found: state.found.length,
    wrongTaps: state.wrong.length,
    firstTap: state.found.filter((r) => r.wrongTaps === 0).length,
    points: state.found.reduce((a, r) => a + r.points, 0),
    medianRtMs: Math.round(median(state.found.map((r) => r.rtMs))),
    byType,
    hardest,
  };
}

export const deltaText = (d: number) => `Δ${d < 10 ? d.toFixed(1) : Math.round(d)}`;
