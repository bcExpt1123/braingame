import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { SPEED_MULT, type PointDriftSettings } from './settings';

export const POINTS_PER_RIGHT = 20;
export const SWITCH_BONUS = 10;
export const MAX_SPEED_BONUS = 10;
export const FAST_MS = 600;
export const SLOW_MS = 2000;

export function speedBonus(rtMs: number): number {
  if (rtMs <= FAST_MS) return MAX_SPEED_BONUS;
  if (rtMs >= SLOW_MS) return 0;
  return Math.round((MAX_SPEED_BONUS * (SLOW_MS - rtMs)) / (SLOW_MS - FAST_MS));
}

export function computeScore(settings: PointDriftSettings, input: { correct: number; switchCorrect: number; speedBonus: number }): ScoreBreakdown {
  const parts: ScorePart[] = [
    { label: 'Right answers', detail: `${input.correct} × ${POINTS_PER_RIGHT}`, points: input.correct * POINTS_PER_RIGHT },
    { label: 'Speed bonus', detail: `up to ${MAX_SPEED_BONUS} per right answer`, points: input.speedBonus },
  ];
  if (input.switchCorrect > 0) parts.push({ label: 'Right after a switch', detail: `${input.switchCorrect} × ${SWITCH_BONUS}`, points: input.switchCorrect * SWITCH_BONUS });
  const value = SPEED_MULT[settings.speed];
  return buildScore(parts, value !== 1 ? { label: `${settings.speed} leaves`, value } : undefined);
}

export function score(settings: PointDriftSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), switchCorrect: n('switchCorrect'), speedBonus: n('speedBonus') });
}

export function scoringRules(_s: PointDriftSettings): string[] {
  return [
    `${POINTS_PER_RIGHT} per right answer, + ${SWITCH_BONUS} more when the color just changed.`,
    `Speed bonus: ${MAX_SPEED_BONUS} for a right answer in ${FAST_MS} ms or less, falling to 0 at ${SLOW_MS / 1000} s.`,
    'Wrong answers and misses (no answer in 3 s) score nothing.',
    `Speed multiplier: slow ×${SPEED_MULT.slow}, medium ×${SPEED_MULT.medium}, fast ×${SPEED_MULT.fast}.`,
  ];
}
