// Shared numbers for the engine and the score. Kept apart from engine.ts so the eagerly loaded
// score code does not pull the word list into the main bundle.
import type { ItemLength } from './settings';

export const POINTS_PER_RIGHT = 10;
/** More than a right row earns, so guessing loses points. */
export const WRONG_PENALTY = 15;
/** Longer items take longer to compare. */
export const LENGTH_MULTIPLIER: Record<ItemLength, number> = { 4: 0.8, 6: 1, 8: 1.25 };
