import { randomInt, type Rng } from '../../core/utils/random';
import type { Direction, Feature } from './settings';

export const SHAPES = ['circle', 'square', 'triangle', 'diamond', 'star', 'hexagon'] as const;
export type Shape = (typeof SHAPES)[number];
/** Our own palette, chosen to stay apart in lightness as well as hue. */
export const COLORS = ['#3f8ee8', '#f28c28', '#2bb5a5', '#e2453b', '#8e5bd6', '#ffd23f'] as const;
export const COLOR_NAMES: Record<string, string> = { '#3f8ee8': 'blue', '#f28c28': 'orange', '#2bb5a5': 'teal', '#e2453b': 'red', '#8e5bd6': 'purple', '#ffd23f': 'yellow' };
/** In shape mode every shape is this color; in color mode every shape is a circle. */
export const PLAIN_COLOR = '#eef1fa';

export interface Item {
  shape: Shape;
  color: string;
}

export type Axis = 'lr' | 'tb';

export interface Frame {
  a: Item;
  b: Item;
  match: boolean;
  axis: Axis;
}

export function isMatch(feature: Feature, a: Item, b: Item): boolean {
  if (feature === 'shape') return a.shape === b.shape;
  if (feature === 'color') return a.color === b.color;
  return a.shape === b.shape && a.color === b.color;
}

const pick = <T,>(xs: readonly T[], rng: Rng) => xs[randomInt(xs.length, rng)];

function randomItem(feature: Feature, rng: Rng): Item {
  return { shape: feature === 'color' ? 'circle' : pick(SHAPES, rng), color: feature === 'shape' ? PLAIN_COLOR : pick(COLORS, rng) };
}

/** Chance that a frame is a match (never twice in a row). */
export const MATCH_CHANCE = 0.25;
/** In "both" mode, share of non-matches that are lures: the same shape or the same color, not both. */
export const LURE_CHANCE = 0.35;

/**
 * Deals the next frame. A match never follows a match, and neither side keeps its last item, so
 * something visibly changes every time.
 */
export function nextFrame(feature: Feature, prev: Frame | null, axis: Axis, rng: Rng = Math.random): Frame {
  const match = !prev?.match && rng() < MATCH_CHANCE;
  for (let tries = 0; tries < 200; tries++) {
    const a = randomItem(feature, rng);
    let b: Item;
    if (match) b = { ...a };
    else if (feature === 'both' && rng() < LURE_CHANCE) {
      const keepShape = rng() < 0.5;
      const other = randomItem(feature, rng);
      b = keepShape ? { shape: a.shape, color: other.color } : { shape: other.shape, color: a.color };
    } else b = randomItem(feature, rng);
    if (isMatch(feature, a, b) !== match) continue;
    if (prev && (same(prev.a, a) || same(prev.b, b))) continue;
    return { a, b, match, axis };
  }
  const a = randomItem(feature, rng);
  return { a, b: match ? { ...a } : randomItem(feature, rng), match: match, axis };
}

const same = (x: Item, y: Item) => x.shape === y.shape && x.color === y.color;

/** Axis for the next frame: mixed flips it after each match. */
export const nextAxis = (direction: Direction, axis: Axis, prevWasMatch: boolean): Axis => (direction === 'mixed' ? (prevWasMatch ? (axis === 'lr' ? 'tb' : 'lr') : axis) : direction);

// ---------- gap ----------

/** Distance between the two shapes as a share of the field: steps the gap moves through. */
export const GAPS = [0.24, 0.34, 0.44, 0.54, 0.64, 0.74, 0.84, 0.92] as const;

export interface Stair {
  level: number;
  streak: number;
}

/** Two catches in a row: wider. A miss: narrower. */
export function stepGap(s: Stair, caught: boolean): Stair {
  if (!caught) return { level: Math.max(0, s.level - 1), streak: 0 };
  if (s.streak + 1 >= 2) return { level: Math.min(GAPS.length - 1, s.level + 1), streak: 0 };
  return { level: s.level, streak: s.streak + 1 };
}

// ---------- scoring ----------

/** Points for a catch: 10, plus more the wider the gap (up to +18 at the widest). */
export const hitPoints = (gap: number) => 10 + Math.round(gap * 20);
export const FALSE_ALARM_PENALTY = 5;

export interface Tally {
  hits: number;
  misses: number;
  falseAlarms: number;
  points: number;
  widestHit: number;
  rts: number[];
}

export const emptyTally = (): Tally => ({ hits: 0, misses: 0, falseAlarms: 0, points: 0, widestHit: 0, rts: [] });

export function addHit(t: Tally, gap: number, rt: number): Tally {
  return { ...t, hits: t.hits + 1, points: t.points + hitPoints(gap), widestHit: Math.max(t.widestHit, gap), rts: [...t.rts, rt] };
}
export const addMiss = (t: Tally): Tally => ({ ...t, misses: t.misses + 1 });
export const addFalseAlarm = (t: Tally): Tally => ({ ...t, falseAlarms: t.falseAlarms + 1, points: t.points - FALSE_ALARM_PENALTY });

export const gapPercent = (gap: number) => Math.round(gap * 100);
