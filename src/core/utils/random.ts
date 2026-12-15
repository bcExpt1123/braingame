export type Rng = () => number;

export function randomInt(maxExclusive: number, rng: Rng = Math.random): number {
  return Math.floor(rng() * maxExclusive);
}

/** Fisher–Yates shuffle; returns a new array. */
export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, rng);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Picks `count` distinct items from `pool` in random order. */
export function pickUnique<T>(pool: readonly T[], count: number, rng: Rng = Math.random): T[] {
  if (count > pool.length) {
    throw new Error(`Cannot pick ${count} unique items from a pool of ${pool.length}`);
  }
  return shuffle(pool, rng).slice(0, count);
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * A small, fast seeded generator (mulberry32). The same seed gives the same sequence on every
 * device, so peers in a multiplayer round can deal identical boards from a shared seed.
 */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random 32-bit seed for seededRng. */
export function newSeed(): number {
  return Math.floor(Math.random() * 4294967296);
}
