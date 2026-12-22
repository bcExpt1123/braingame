import { pickUnique, type Rng } from '../../core/utils/random';

/*
 * Letters for brief flashes in side vision, shared with Tight Letters. Capitals only, leaving out ones
 * that are easy to mix up at a glance (I/J/L, O/Q/C/G, V/W) and the shell's shortcut keys (N, P, S, X),
 * so typing an answer never pauses or restarts the game.
 */
export const LETTERS = 'ABDEFHKMRTUYZ'.split('');

export const isGameLetter = (key: string) => key.length === 1 && LETTERS.includes(key.toUpperCase());
/** Shown over each spot right after a flash, so the letters can't linger on screen. */
export const MASK_CHAR = '#';

export function pickLetters(count: number, rng: Rng = Math.random, exclude: readonly string[] = []): string[] {
  return pickUnique(
    LETTERS.filter((l) => !exclude.includes(l)),
    count,
    rng,
  );
}

/** Letter height in CSS px for a spot `distancePx` from where you look: further out, bigger, so it stays readable. */
export function letterPx(distancePx: number): number {
  return Math.round(16 + 0.11 * Math.max(0, distancePx));
}
