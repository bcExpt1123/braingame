import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { RuleSwapSettings } from './settings';

export const POINTS_PER_RIGHT = 20;
export const MAX_SPEED_BONUS = 10;
/** Full speed bonus at or under this time… */
export const FAST_MS = 600;
/** …falling to nothing here. */
export const SLOW_MS = 2000;
export const ERROR_PENALTY = 15;
export const HIDDEN_MULT = 1.25;

export function speedBonus(rtMs: number): number {
  if (rtMs <= FAST_MS) return MAX_SPEED_BONUS;
  if (rtMs >= SLOW_MS) return 0;
  return Math.round((MAX_SPEED_BONUS * (SLOW_MS - rtMs)) / (SLOW_MS - FAST_MS));
}

export function computeScore(settings: RuleSwapSettings, input: { correct: number; errors: number; speedBonus: number }): ScoreBreakdown {
  const parts: ScorePart[] = [
    { label: 'Right matches', detail: `${input.correct} × ${POINTS_PER_RIGHT}`, points: input.correct * POINTS_PER_RIGHT },
    { label: 'Speed bonus', detail: `up to ${MAX_SPEED_BONUS} per right match`, points: input.speedBonus },
  ];
  if (input.errors > 0) parts.push({ label: 'Errors', detail: `${input.errors} × −${ERROR_PENALTY}`, points: -input.errors * ERROR_PENALTY });
  return buildScore(parts, settings.cue === 'hidden' ? { label: 'hidden cue', value: HIDDEN_MULT } : undefined);
}

export function score(settings: RuleSwapSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), errors: n('errors'), speedBonus: n('speedBonus') });
}

export function scoringRules(_s: RuleSwapSettings): string[] {
  return [
    `${POINTS_PER_RIGHT} points per right match.`,
    `Speed bonus: ${MAX_SPEED_BONUS} for a right match in ${FAST_MS} ms or less, falling to 0 at ${SLOW_MS / 1000} s.`,
    `−${ERROR_PENALTY} per wrong match.`,
    `Hidden cue: total × ${HIDDEN_MULT}.`,
  ];
}
