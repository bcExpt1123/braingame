import { randomInt, shuffle, type Rng } from '../../core/utils/random';

export const COLORS = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'] as const;
export const OBJECTS = ['cup', 'box', 'ball', 'bottle', 'bag', 'book'] as const;

export interface Item {
  color: number;
  object: number;
}

export const itemName = (i: Item) => `${COLORS[i.color]} ${OBJECTS[i.object]}`;

/**
 * A shelf of distinct items built to confuse: only a few colors and a few objects, so every item shares its
 * color or its object with another. With `size` items it uses ceil(√size)+1 of each.
 */
export function makeShelf(size: number, rng: Rng = Math.random): Item[] {
  const k = Math.min(COLORS.length, Math.ceil(Math.sqrt(size)) + 1);
  const colors = shuffle([...COLORS.keys()], rng).slice(0, k);
  const objects = shuffle([...OBJECTS.keys()], rng).slice(0, k);
  const all = colors.flatMap((color) => objects.map((object) => ({ color, object })));
  for (;;) {
    const shelf = shuffle(all, rng).slice(0, size);
    // Every item shares its color or its object with another, so none can be found by one word alone.
    if (shelf.every((it) => shelf.some((o) => o !== it && (o.color === it.color || o.object === it.object)))) return shelf;
  }
}

/** The errands: `length` different shelf positions, in order. */
export function makeErrands(shelf: readonly Item[], length: number, rng: Rng = Math.random): number[] {
  return shuffle([...shelf.keys()], rng).slice(0, Math.min(length, shelf.length));
}

const VERBS = ['Pick up', 'Get', 'Grab', 'Fetch'];

/** "Pick up the red cup, then the blue box, and last the green ball." */
export function sentence(shelf: readonly Item[], errands: readonly number[], rng: Rng = Math.random): string {
  const names = errands.map((i) => `the ${itemName(shelf[i])}`);
  const verb = VERBS[randomInt(VERBS.length, rng)];
  if (names.length === 1) return `${verb} ${names[0]}.`;
  const middle = names.slice(1, -1).map((n) => `, then ${n}`).join('');
  return `${verb} ${names[0]}${middle}, and last ${names[names.length - 1]}.`;
}

/** Steps in the right place, comparing position by position. */
export const rightSteps = (errands: readonly number[], given: readonly number[]) => errands.filter((e, i) => given[i] === e).length;

/** How long the text stays up in text mode: 1.5 s + 0.9 s per errand. */
export const readMs = (length: number) => 1500 + 900 * length;

export interface RoundResult {
  round: number;
  length: number;
  right: number;
}

export interface ErrandSummary {
  rounds: number;
  steps: number;
  right: number;
  accuracy: number;
  perfect: number;
}

export function summarize(results: readonly RoundResult[]): ErrandSummary {
  const steps = results.reduce((a, r) => a + r.length, 0);
  const right = results.reduce((a, r) => a + r.right, 0);
  return {
    rounds: results.length,
    steps,
    right,
    accuracy: steps ? Math.round((right / steps) * 100) : 0,
    perfect: results.filter((r) => r.right === r.length).length,
  };
}

