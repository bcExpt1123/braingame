import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { FACTOR_MULT, type RecipeScalerSettings } from './settings';

export const POINTS_PER_RIGHT = 10;
export const WRONG_PENALTY = 5;

export function computeScore(settings: RecipeScalerSettings, input: { correct: number; wrong: number }): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Right amounts', detail: `${input.correct} × ${POINTS_PER_RIGHT}`, points: input.correct * POINTS_PER_RIGHT }];
  if (input.wrong > 0) parts.push({ label: 'Wrong amounts', detail: `${input.wrong} × −${WRONG_PENALTY}`, points: -input.wrong * WRONG_PENALTY });
  const value = FACTOR_MULT[settings.factors];
  return buildScore(parts, value !== 1 ? { label: `${settings.factors} factors`, value } : undefined);
}

export function score(settings: RecipeScalerSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), wrong: n('wrong') });
}

export function scoringRules(_s: RecipeScalerSettings): string[] {
  return [
    `${POINTS_PER_RIGHT} per right amount; −${WRONG_PENALTY} per wrong or empty one.`,
    'Any way of writing a number counts: 1 1/2, 1½, 3/2 and 1.5 are all the same.',
    `Factor multiplier: simple ×${FACTOR_MULT.simple}, mixed ×${FACTOR_MULT.mixed}, tricky ×${FACTOR_MULT.tricky}.`,
  ];
}
