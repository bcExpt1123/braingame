import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { RotationMode, TurnedMapSettings } from './settings';

export const POINTS_PER_ITEM = 10;
export const PERFECT_ROUND_BONUS = 10;
export const ROTATION_MULTIPLIER: Record<RotationMode, number> = { quarter: 1, any: 1.3 };
export const GRID_MULTIPLIER: Record<number, number> = { 4: 1, 5: 1.15, 6: 1.3 };

export function difficultyMultiplier(s: TurnedMapSettings): number {
  return Math.round((ROTATION_MULTIPLIER[s.rotation] ?? 1) * (GRID_MULTIPLIER[s.grid] ?? 1) * 100) / 100;
}

export interface TurnedMapScoreInput {
  correct: number;
  items: number;
  perfectRounds: number;
}

/** Score = (10 per item put back right + 10 per perfect round) × rotation × grid size. */
export function computeScore(settings: TurnedMapSettings, input: TurnedMapScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [
    { label: 'Items put back right', detail: `${input.correct} of ${input.items} × ${POINTS_PER_ITEM}`, points: input.correct * POINTS_PER_ITEM },
  ];
  if (input.perfectRounds > 0) {
    parts.push({ label: 'Perfect rounds', detail: `${input.perfectRounds} × ${PERFECT_ROUND_BONUS}`, points: input.perfectRounds * PERFECT_ROUND_BONUS });
  }
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Rotation × grid', value: mult } : undefined);
}

export function score(settings: TurnedMapSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), items: n('items'), perfectRounds: n('perfectRounds') });
}

export function scoringRules(s: TurnedMapSettings): string[] {
  return [
    `${POINTS_PER_ITEM} points for every item put back on the right cell of the turned map.`,
    `+${PERFECT_ROUND_BONUS} for every round with all items right.`,
    `Rotation multiplier: 90° steps ×${ROTATION_MULTIPLIER.quarter}, any angle ×${ROTATION_MULTIPLIER.any}. Grid multiplier: 4×4 ×${GRID_MULTIPLIER[4]}, 5×5 ×${GRID_MULTIPLIER[5]}, 6×6 ×${GRID_MULTIPLIER[6]} (this round: ×${difficultyMultiplier(s)}).`,
    'More items give more points to win, but are harder to keep in mind.',
  ];
}
