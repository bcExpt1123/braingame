import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { BallCount, BallTrackSettings, MoveTime, Speed } from './settings';

/** Each target found is worth this × the number of targets that round. */
export const POINTS_PER_TARGET = 5;
/** A perfect round adds this × the number of targets. */
export const PERFECT_BONUS_PER_TARGET = 10;

export const SPEED_MULTIPLIER: Record<Speed, number> = { slow: 0.8, normal: 1, fast: 1.3 };
export const BALLS_MULTIPLIER: Record<BallCount, number> = { 6: 0.85, 8: 1, 10: 1.1, 12: 1.2, 14: 1.3 };
export const MOVE_MULTIPLIER: Record<MoveTime, number> = { 5: 0.9, 8: 1, 12: 1.15 };

export interface BallTrackScoreInput {
  found: number;
  perfect: number;
  /** Σ targets × found, over rounds. */
  weightedFound: number;
  /** Σ targets, over perfect rounds. */
  weightedPerfect: number;
}

export function difficultyMultiplier(s: BallTrackSettings): number {
  return Math.round((SPEED_MULTIPLIER[s.speed] ?? 1) * (BALLS_MULTIPLIER[s.balls] ?? 1) * (MOVE_MULTIPLIER[s.moveSec] ?? 1) * 100) / 100;
}

/**
 * Score = (5 × targets per target found + 10 × targets per perfect round) × difficulty
 * (speed × balls on the board × how long they move). Tracking more targets is worth more per find.
 */
export function computeScore(settings: BallTrackSettings, input: BallTrackScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Targets found', detail: `${input.found} found, ${POINTS_PER_TARGET} × targets each`, points: input.weightedFound * POINTS_PER_TARGET }];
  if (input.perfect > 0) {
    parts.push({ label: 'Perfect rounds', detail: `${input.perfect} rounds, ${PERFECT_BONUS_PER_TARGET} × targets each`, points: input.weightedPerfect * PERFECT_BONUS_PER_TARGET });
  }
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: BallTrackSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { found: n('found'), perfect: n('perfect'), weightedFound: n('weightedFound'), weightedPerfect: n('weightedPerfect') });
}

export function scoringRules(s: BallTrackSettings): string[] {
  return [
    `Each target you find is worth ${POINTS_PER_TARGET} × the number of targets that round (3 targets: ${POINTS_PER_TARGET * 3} each).`,
    `A perfect round, every target found, adds ${PERFECT_BONUS_PER_TARGET} × the number of targets.`,
    `Difficulty: fast ×${SPEED_MULTIPLIER.fast}, slow ×${SPEED_MULTIPLIER.slow}; 14 balls ×${BALLS_MULTIPLIER[14]} … 6 balls ×${BALLS_MULTIPLIER[6]}; moving 12 s ×${MOVE_MULTIPLIER[12]}, 5 s ×${MOVE_MULTIPLIER[5]} (this game: ×${difficultyMultiplier(s)}).`,
  ];
}
