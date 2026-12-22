import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { MAX_SPEED_BONUS, POINTS_CORRECT } from './engine';
import type { Closeness, DotRange, FairSplitSettings } from './settings';

export const CLOSENESS_MULTIPLIER: Record<Closeness, number> = { easy: 0.8, normal: 1, hard: 1.3 };
export const DOTS_MULTIPLIER: Record<DotRange, number> = { few: 0.9, some: 1, many: 1.1 };

export function difficultyMultiplier(s: FairSplitSettings): number {
  return Math.round((CLOSENESS_MULTIPLIER[s.closeness] ?? 1) * (DOTS_MULTIPLIER[s.dots] ?? 1) * 100) / 100;
}

export interface FairSplitScoreInput {
  correct: number;
  speedBonus: number;
}

/** Score = (50 per right answer + speed bonus) × closeness × dot count. Wrong answers and timeouts score nothing. */
export function computeScore(settings: FairSplitSettings, input: FairSplitScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Right answers', detail: `${input.correct} × ${POINTS_CORRECT}`, points: input.correct * POINTS_CORRECT }];
  if (input.speedBonus > 0) parts.push({ label: 'Speed bonus', detail: `up to ${MAX_SPEED_BONUS} per answer`, points: input.speedBonus });
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: `${settings.closeness} split · ${settings.dots} dots`, value: mult } : undefined);
}

export function score(settings: FairSplitSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), speedBonus: n('speedBonus') });
}

export function scoringRules(s: FairSplitSettings): string[] {
  return [
    `${POINTS_CORRECT} points for each right answer.`,
    `Speed bonus: up to ${MAX_SPEED_BONUS} more for a right answer, falling evenly to 0 at the time limit (${s.itemSec} s).`,
    'A wrong answer or running out of time scores nothing.',
    `Difficulty: easy split ×${CLOSENESS_MULTIPLIER.easy}, hard ×${CLOSENESS_MULTIPLIER.hard}; few dots ×${DOTS_MULTIPLIER.few}, many ×${DOTS_MULTIPLIER.many} (this round: ×${difficultyMultiplier(s)}).`,
  ];
}
