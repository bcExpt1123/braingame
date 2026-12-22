import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { SoundSightSettings } from './settings';

export const POINTS_PER_RIGHT = 20;
export const MAX_SPEED_BONUS = 10;
export const ERROR_PENALTY = 10;
export const CONFLICT_MULTIPLIER: Record<number, number> = { 0: 0.8, 25: 1, 50: 1.15, 75: 1.3 };

/** Bonus for one right answer: 10 when instant, falling linearly to 0 at the time limit. */
export function speedBonus(rtMs: number, limitS: number): number {
  return Math.max(0, Math.round(MAX_SPEED_BONUS * (1 - rtMs / (limitS * 1000))));
}

export interface SoundSightScoreInput {
  right: number;
  speedBonus: number;
  wrong: number;
  timeouts: number;
}

export function computeScore(settings: SoundSightSettings, input: SoundSightScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [
    { label: 'Right answers', detail: `${input.right} × ${POINTS_PER_RIGHT}`, points: input.right * POINTS_PER_RIGHT },
    { label: 'Speed bonus', detail: `up to ${MAX_SPEED_BONUS} per right answer`, points: input.speedBonus },
  ];
  const errors = input.wrong + input.timeouts;
  if (errors) parts.push({ label: 'Errors', detail: `${input.wrong} wrong + ${input.timeouts} too slow, × −${ERROR_PENALTY}`, points: -errors * ERROR_PENALTY });
  const mult = CONFLICT_MULTIPLIER[settings.conflictPct] ?? 1;
  return buildScore(parts, mult !== 1 ? { label: `${settings.conflictPct}% conflict`, value: mult } : undefined);
}

export function score(settings: SoundSightSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { right: n('right'), speedBonus: n('speedBonus'), wrong: n('wrong'), timeouts: n('timeouts') });
}

export function scoringRules(s: SoundSightSettings): string[] {
  return [
    `${POINTS_PER_RIGHT} points for each right tile.`,
    `Speed bonus: up to ${MAX_SPEED_BONUS} more per right answer, falling to 0 at the ${s.limitS} s limit.`,
    `−${ERROR_PENALTY} for each wrong tile and each card left unanswered.`,
    `Conflict multiplier: 0% ×${CONFLICT_MULTIPLIER[0]}, 25% ×${CONFLICT_MULTIPLIER[25]}, 50% ×${CONFLICT_MULTIPLIER[50]}, 75% ×${CONFLICT_MULTIPLIER[75]} (this round ×${CONFLICT_MULTIPLIER[s.conflictPct] ?? 1}).`,
  ];
}
