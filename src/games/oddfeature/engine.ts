import { median } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import type { OddFeatureSettings } from './settings';

export const SHAPES = ['circle', 'square', 'triangle', 'diamond'] as const;
export const COLORS = ['red', 'blue', 'green', 'gold'] as const;
export const PATTERNS = ['solid', 'striped', 'dotted', 'outline'] as const;
export const SIZES = ['large', 'small'] as const;

/** Feature values as indexes: [shape, color, pattern, size]. Unused features stay 0. */
export type Obj = [number, number, number, number];
const VALUES = [SHAPES.length, COLORS.length, PATTERNS.length, SIZES.length];

export function key(o: Obj): string {
  return o.join('');
}

export function describeObj(o: Obj, features: number): string {
  const parts = [features >= 4 ? SIZES[o[3]] : '', features >= 3 ? PATTERNS[o[2]] : '', COLORS[o[1]], SHAPES[o[0]]];
  return parts.filter(Boolean).join(' ');
}

function randomObj(features: number, rng: Rng): Obj {
  return [0, 1, 2, 3].map((f) => (f < features ? randomInt(VALUES[f], rng) : 0)) as Obj;
}

export interface Board {
  /** The objects in the order they are laid out. */
  objects: Obj[];
  /** Index of the unique object. */
  odd: number;
  /** Grid cell of each object. */
  cells: number[];
  cols: number;
  rows: number;
}

export function gridFor(count: number): { cols: number; rows: number } {
  const cols = count <= 7 ? 4 : count <= 15 ? 5 : 6;
  return { cols, rows: Math.ceil((count * 1.35) / cols) };
}

/**
 * One unique object and (count − 1) / 2 pairs of twins, all different from each other. The unique
 * object shares every one of its feature values with some other object, so no single feature gives
 * it away: it can only be found by its combination.
 */
export function makeBoard(settings: Pick<OddFeatureSettings, 'count' | 'features'>, rng: Rng = Math.random): Board {
  const pairs = (settings.count - 1) / 2;
  for (;;) {
    const odd = randomObj(settings.features, rng);
    const used = new Set([key(odd)]);
    const twins: Obj[] = [];
    for (let tries = 0; twins.length < pairs && tries < 400; tries++) {
      const o = randomObj(settings.features, rng);
      if (used.has(key(o))) continue;
      used.add(key(o));
      twins.push(o);
    }
    if (twins.length < pairs) continue;
    const covered = [0, 1, 2, 3].every((f) => f >= settings.features || twins.some((t) => t[f] === odd[f]));
    if (!covered) continue;
    const objects = shuffle([odd, ...twins, ...twins.map((t) => [...t] as Obj)], rng);
    const { cols, rows } = gridFor(settings.count);
    const cells = shuffle(Array.from({ length: cols * rows }, (_, i) => i), rng).slice(0, objects.length);
    return { objects, odd: objects.indexOf(odd), cells, cols, rows };
  }
}

/** Index of the other object just like this one, or −1 for the unique one. */
export function twinOf(b: Board, i: number): number {
  const k = key(b.objects[i]);
  return b.objects.findIndex((o, j) => j !== i && key(o) === k);
}

export interface BoardResult {
  n: number;
  found: boolean;
  wrongTaps: number;
  /** Time to find it, ms (null when time ran out). */
  ms: number | null;
}

export interface OddSummary {
  boards: number;
  found: number;
  wrongTaps: number;
  medianMs: number;
}

export function summarize(results: readonly BoardResult[]): OddSummary {
  const found = results.filter((r) => r.found);
  return {
    boards: results.length,
    found: found.length,
    wrongTaps: results.reduce((s, r) => s + r.wrongTaps, 0),
    medianMs: Math.round(median(found.map((r) => r.ms ?? 0))),
  };
}
