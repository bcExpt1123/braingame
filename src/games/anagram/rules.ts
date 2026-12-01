// Shared numbers for the engine and the score. Kept apart from words.ts so the eagerly loaded
// score code does not pull the word list into the main bundle.

export const MIN_WORD_LENGTH = 4;
export const MAX_WORD_LENGTH = 8;

/** Words get one letter longer after this many solved words. */
export const SOLVED_PER_STEP = 3;

/** Points for solving a word, by its length. */
export const POINTS_BY_LENGTH: Record<number, number> = { 4: 40, 5: 60, 6: 90, 7: 130, 8: 180 };

export const HINT_COST = 10;

export function wordPoints(length: number): number {
  return POINTS_BY_LENGTH[Math.min(MAX_WORD_LENGTH, Math.max(MIN_WORD_LENGTH, length))];
}
