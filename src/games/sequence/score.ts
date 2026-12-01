import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { MIN_START, type SequenceSettings, type SpeedId } from './settings';

/** Points per item of every sequence recalled correctly. */
export const POINTS_PER_ITEM = 10;

export const ORDER_MULTIPLIER = { forward: 1, backward: 1.3 } as const;
/** Only applies to squares mode. */
export const GRID_MULTIPLIER: Record<number, number> = { 3: 1, 4: 1.1 };
/** Fewer lives means fewer second chances. */
export const LIVES_MULTIPLIER: Record<number, number> = { 1: 1.2, 2: 1, 3: 0.85 };
export const SPEED_MULTIPLIER: Record<SpeedId, number> = { slow: 0.9, normal: 1, fast: 1.15 };

export interface SequenceScoreInput {
  /** Σ length over sequences recalled correctly. */
  recalledItems: number;
  recalled: number;
  bestSpan: number;
}

/** Points the lengths below the start length would have earned (2 … start − 1). */
export function headStartPoints(startLength: number): number {
  let sum = 0;
  for (let l = MIN_START; l < startLength; l++) sum += l * POINTS_PER_ITEM;
  return sum;
}

/** "length 2" or "lengths 2–4": the lengths skipped by starting at `startLength`. */
const lengthsText = (startLength: number) =>
  startLength - 1 === MIN_START ? `length ${MIN_START}` : `lengths ${MIN_START}–${startLength - 1}`;

export function difficultyMultiplier(s: SequenceSettings): number {
  let m = ORDER_MULTIPLIER[s.order] * (LIVES_MULTIPLIER[s.lives] ?? 1) * (SPEED_MULTIPLIER[s.speed] ?? 1);
  if (s.mode === 'squares') m *= GRID_MULTIPLIER[s.grid] ?? 1;
  return Math.round(m * 100) / 100;
}

/**
 * Score = (10 × Σ length of recalled sequences + head start) × difficulty multiplier.
 * The head start credits the shorter lengths you skipped by starting higher, once you recall
 * at least one sequence of the start length.
 */
export function computeScore(settings: SequenceSettings, input: SequenceScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [
    { label: 'Sequences recalled', detail: `${input.recalled} ${input.recalled === 1 ? 'sequence' : 'sequences'}, ${input.recalledItems} items × ${POINTS_PER_ITEM}`, points: input.recalledItems * POINTS_PER_ITEM },
  ];
  const head = headStartPoints(settings.startLength);
  if (head > 0 && input.bestSpan >= settings.startLength) {
    parts.push({ label: 'Head start', detail: lengthsText(settings.startLength), points: head });
  }
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: SequenceSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { recalledItems: n('recalledItems'), recalled: n('recalled'), bestSpan: n('bestSpan') });
}

export function scoringRules(s: SequenceSettings): string[] {
  const rules = [
    `${POINTS_PER_ITEM} points per item of every sequence you get right, so a sequence of 6 earns 60. Each success makes the next one an item longer.`,
    `A wrong item costs a life, and you get a new sequence of the same length. The game ends when your lives run out.`,
  ];
  if (s.startLength > MIN_START) {
    rules.push(`Head start: starting at ${s.startLength} adds ${headStartPoints(s.startLength)} points for ${lengthsText(s.startLength)} once you recall a sequence of ${s.startLength}.`);
  }
  rules.push(
    `Difficulty multiplier: backward ×${ORDER_MULTIPLIER.backward}; 4×4 grid ×${GRID_MULTIPLIER[4]}; 1 life ×${LIVES_MULTIPLIER[1]}, 3 lives ×${LIVES_MULTIPLIER[3]}; fast ×${SPEED_MULTIPLIER.fast}, slow ×${SPEED_MULTIPLIER.slow} (this game: ×${difficultyMultiplier(s)}).`,
  );
  return rules;
}
