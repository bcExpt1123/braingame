import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { BONUS_MAX, BONUS_ZERO_MS } from './engine';
import type { CardShiftSettings, SwitchRate } from './settings';

export const POINTS_PER_CORRECT = 10;
/** For a wrong pile or no answer in time. */
export const ERROR_PENALTY = 10;

export const SWITCH_MULTIPLIER: Record<SwitchRate, number> = { low: 0.9, medium: 1, high: 1.15 };
export const REVERSAL_MULTIPLIER = 1.2;

export interface CardShiftScoreInput {
  correct: number;
  /** Wrong piles + misses. */
  errors: number;
  speedBonus: number;
}

export function difficultyMultiplier(s: CardShiftSettings): number {
  return Math.round((SWITCH_MULTIPLIER[s.switchRate] ?? 1) * (s.reversals ? REVERSAL_MULTIPLIER : 1) * 100) / 100;
}

/** Score = (10 per right sort + speed bonus − 10 per error) × difficulty (switch rate × reversals). */
export function computeScore(settings: CardShiftSettings, input: CardShiftScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Right sorts', detail: `${input.correct} × ${POINTS_PER_CORRECT}`, points: input.correct * POINTS_PER_CORRECT }];
  if (input.speedBonus > 0) parts.push({ label: 'Speed bonus', detail: `up to ${BONUS_MAX} per right sort`, points: input.speedBonus });
  if (input.errors > 0) parts.push({ label: 'Errors', detail: `${input.errors} × −${ERROR_PENALTY}`, points: -input.errors * ERROR_PENALTY });
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: CardShiftSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), errors: n('wrong') + n('missed'), speedBonus: n('speedBonus') });
}

export function scoringRules(s: CardShiftSettings): string[] {
  return [
    `${POINTS_PER_CORRECT} points for each card put on the right pile.`,
    `Speed bonus on each right sort: ${BONUS_MAX} for an instant answer, falling evenly to 0 at ${BONUS_ZERO_MS / 1000} s (1 s: ${Math.round(BONUS_MAX * (1 - 1000 / BONUS_ZERO_MS))}).`,
    `−${ERROR_PENALTY} for each wrong pile or card left too long.`,
    `Difficulty: switches very often ×${SWITCH_MULTIPLIER.high}, sometimes ×${SWITCH_MULTIPLIER.low}; reversals ×${REVERSAL_MULTIPLIER} (this game: ×${difficultyMultiplier(s)}).`,
  ];
}
