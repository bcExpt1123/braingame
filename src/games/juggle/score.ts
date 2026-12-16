import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import type { JuggleSettings, JuggleTime, RecallOrder } from './settings';

/** Each number in its right place is worth this × the number of balls. */
export const POINTS_PER_BALL = 5;

export const ORDER_MULTIPLIER: Record<RecallOrder, number> = { forward: 1, reverse: 1.25 };
/** A longer juggle means holding the order for longer while the numbers fly about. */
export const TIME_MULTIPLIER: Record<JuggleTime, number> = { 3: 0.9, 6: 1, 10: 1.15 };

export function pointsPerNumber(s: JuggleSettings): number {
  return POINTS_PER_BALL * s.balls;
}

export function difficultyMultiplier(s: JuggleSettings): number {
  return Math.round((ORDER_MULTIPLIER[s.order] ?? 1) * (TIME_MULTIPLIER[s.juggleSec] ?? 1) * 100) / 100;
}

/** Score = right numbers × (5 × balls) × difficulty (reverse order × juggle time). */
export function computeScore(settings: JuggleSettings, input: { correct: number }): ScoreBreakdown {
  const per = pointsPerNumber(settings);
  const mult = difficultyMultiplier(settings);
  return buildScore([{ label: 'Numbers in place', detail: `${input.correct} × ${per}`, points: input.correct * per }], mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: JuggleSettings, outcome: GameOutcome): ScoreBreakdown {
  return computeScore(settings, { correct: Number(outcome.stats.correct ?? 0) || 0 });
}

export function scoringRules(s: JuggleSettings): string[] {
  return [
    `Each number typed in its right place is worth ${POINTS_PER_BALL} × the number of balls (${s.balls} balls: ${pointsPerNumber(s)} each). A number in the wrong place scores nothing.`,
    `Difficulty: reverse order ×${ORDER_MULTIPLIER.reverse}; juggling 10 s ×${TIME_MULTIPLIER[10]}, 3 s ×${TIME_MULTIPLIER[3]} (this game: ×${difficultyMultiplier(s)}).`,
  ];
}
