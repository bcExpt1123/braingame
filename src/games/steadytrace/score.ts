import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { REDUCED_MOTION_MAX_SPEED, STREAK_BLOCK_MS } from './engine';
import type { RingSizeId, SpeedId, SteadyTraceSettings } from './settings';

/** Points per second inside the ring. */
export const POINTS_PER_SEC = 10;
/** Points for each full 5 s of one unbroken streak. */
export const STREAK_BLOCK_POINTS = 15;

export const SIZE_MULTIPLIER: Record<RingSizeId, number> = { large: 1, medium: 1.15, small: 1.3, smaller: 1.45, smallest: 1.6 };
export const SPEED_MULTIPLIER: Record<SpeedId, number> = { slow: 1, medium: 1.15, fast: 1.3, faster: 1.45, fastest: 1.6 };

/** With reduced motion the speed is capped, so the speed setting earns nothing extra. */
export function difficultyMultiplier(s: SteadyTraceSettings, capped = false): number {
  const m = (SIZE_MULTIPLIER[s.size] ?? 1) * (capped ? 1 : (SPEED_MULTIPLIER[s.speed] ?? 1));
  return Math.round(m * 100) / 100;
}

export interface SteadyTraceScoreInput {
  onTargetSec: number;
  streakBlocks: number;
  capped: boolean;
}

/** Score = (10 × seconds inside + 15 × full 5 s blocks of unbroken streaks) × difficulty. */
export function computeScore(settings: SteadyTraceSettings, input: SteadyTraceScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [
    { label: 'Time on target', detail: `${input.onTargetSec} s × ${POINTS_PER_SEC}`, points: Math.round(input.onTargetSec * POINTS_PER_SEC) },
  ];
  if (input.streakBlocks > 0) {
    parts.push({ label: 'Streak bonus', detail: `${input.streakBlocks} × ${STREAK_BLOCK_POINTS} (each full ${STREAK_BLOCK_MS / 1000} s unbroken)`, points: input.streakBlocks * STREAK_BLOCK_POINTS });
  }
  const mult = difficultyMultiplier(settings, input.capped);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: SteadyTraceSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, {
    onTargetSec: n('onTargetSec'),
    streakBlocks: n('streakBlocks'),
    capped: outcome.stats.speedCapped === 'yes',
  });
}

export function scoringRules(s: SteadyTraceSettings): string[] {
  return [
    `${POINTS_PER_SEC} points for every second your pointer (or dot) is inside the ring.`,
    `Streak bonus: ${STREAK_BLOCK_POINTS} more for every full ${STREAK_BLOCK_MS / 1000} s you stay inside without slipping out.`,
    'Every 10 s the ring speeds up, shrinks a little and changes course more often.',
    `Difficulty multiplier: medium ring ×${SIZE_MULTIPLIER.medium}, small ×${SIZE_MULTIPLIER.small}, smaller ×${SIZE_MULTIPLIER.smaller}, smallest ×${SIZE_MULTIPLIER.smallest}; medium speed ×${SPEED_MULTIPLIER.medium}, fast ×${SPEED_MULTIPLIER.fast}, faster ×${SPEED_MULTIPLIER.faster}, fastest ×${SPEED_MULTIPLIER.fastest} (this round: ×${difficultyMultiplier(s)}).`,
    `With reduced motion on, the ring never goes faster than ${REDUCED_MOTION_MAX_SPEED} units/s and the speed multiplier is ×1.`,
  ];
}
