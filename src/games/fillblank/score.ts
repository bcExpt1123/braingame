import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { MAX_SPEED_BONUS, POINTS_CORRECT } from './engine';
import type { FillBlankSettings, LevelSetting } from './settings';

export const LEVEL_MULTIPLIER: Record<LevelSetting, number> = { easy: 0.8, medium: 1, hard: 1.3, mixed: 1.1 };

export interface FillBlankScoreInput {
  correct: number;
  speedBonus: number;
}

/** Score = (50 per right answer + speed bonus) × level. */
export function computeScore(settings: FillBlankSettings, input: FillBlankScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Right answers', detail: `${input.correct} × ${POINTS_CORRECT}`, points: input.correct * POINTS_CORRECT }];
  if (input.speedBonus > 0) parts.push({ label: 'Speed bonus', detail: `up to ${MAX_SPEED_BONUS} per answer`, points: input.speedBonus });
  const mult = LEVEL_MULTIPLIER[settings.level] ?? 1;
  return buildScore(parts, mult !== 1 ? { label: `${settings.level} level`, value: mult } : undefined);
}

export function score(settings: FillBlankSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), speedBonus: n('speedBonus') });
}

export function scoringRules(s: FillBlankSettings): string[] {
  return [
    `${POINTS_CORRECT} points for each right answer.`,
    `Speed bonus: up to ${MAX_SPEED_BONUS} more for a right answer, falling evenly to 0 at the time limit (${s.questionSec} s).`,
    'A wrong answer or running out of time scores nothing.',
    `Level: easy ×${LEVEL_MULTIPLIER.easy}, medium ×1, hard ×${LEVEL_MULTIPLIER.hard}, mixed ×${LEVEL_MULTIPLIER.mixed} (this round: ×${LEVEL_MULTIPLIER[s.level]}).`,
  ];
}
