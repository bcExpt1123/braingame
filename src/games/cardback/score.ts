import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { POINTS_PER_CORRECT } from './engine';
import { dimensionOf, type CardBackSettings, type Dimension } from './settings';

/** Suit & rank rounds have four answers to choose from, so they are worth more. */
export const DIMENSION_MULTIPLIER: Record<Dimension, number> = { suit: 1, rank: 1, both: 1.5 };

export interface CardBackScoreInput {
  correct: number;
}

/** Score = right answers × 10 × N × dimension multiplier. */
export function computeScore(settings: CardBackSettings, input: CardBackScoreInput): ScoreBreakdown {
  const per = POINTS_PER_CORRECT * settings.n;
  const parts: ScorePart[] = [{ label: 'Right answers', detail: `${input.correct} × ${POINTS_PER_CORRECT} × ${settings.n}-back`, points: input.correct * per }];
  const mult = DIMENSION_MULTIPLIER[settings.dimension] ?? 1;
  return buildScore(parts, mult !== 1 ? { label: dimensionOf(settings.dimension).label, value: mult } : undefined);
}

export function score(settings: CardBackSettings, outcome: GameOutcome): ScoreBreakdown {
  return computeScore(settings, { correct: Number(outcome.stats.correct ?? 0) || 0 });
}

export function scoringRules(s: CardBackSettings): string[] {
  return [
    `${POINTS_PER_CORRECT} × N points for each right answer (${POINTS_PER_CORRECT * s.n} at ${s.n}-back). A wrong answer earns nothing.`,
    'The first N cards are only shown, to remember: there is nothing N back to compare them with yet.',
    `Suit & rank rounds ×${DIMENSION_MULTIPLIER.both}: you choose between same suit, same rank, both (the same card) and neither (this round: ×${DIMENSION_MULTIPLIER[s.dimension]}).`,
  ];
}
