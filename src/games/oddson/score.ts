import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { LIMIT_MS, MAX_SPEED_BONUS, POINTS_CORRECT } from './engine';
import type { Closeness, OddsOnSettings } from './settings';

export const CLOSENESS_MULTIPLIER: Record<Closeness, number> = { easy: 0.8, normal: 1, hard: 1.3 };

export function difficultyMultiplier(s: OddsOnSettings): number {
  return CLOSENESS_MULTIPLIER[s.closeness] ?? 1;
}

export interface OddsOnScoreInput {
  correct: number;
  speedBonus: number;
}

/** Score = (50 per right pick + speed bonus) × closeness. */
export function computeScore(settings: OddsOnSettings, input: OddsOnScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Right picks', detail: `${input.correct} × ${POINTS_CORRECT}`, points: input.correct * POINTS_CORRECT }];
  if (input.speedBonus > 0) parts.push({ label: 'Speed bonus', detail: `up to ${MAX_SPEED_BONUS} per pick`, points: input.speedBonus });
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: `${settings.closeness} odds`, value: mult } : undefined);
}

export function score(settings: OddsOnSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), speedBonus: n('speedBonus') });
}

export function scoringRules(s: OddsOnSettings): string[] {
  return [
    `${POINTS_CORRECT} points for each right pick.`,
    `Speed bonus: up to ${MAX_SPEED_BONUS} more for a right pick, falling evenly to 0 at the ${LIMIT_MS / 1000} s time limit.`,
    'A wrong pick or running out of time scores nothing.',
    `Difficulty: easy ×${CLOSENESS_MULTIPLIER.easy}, normal ×1, hard ×${CLOSENESS_MULTIPLIER.hard} (this round: ×${difficultyMultiplier(s)}).`,
  ];
}
