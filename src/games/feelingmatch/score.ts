import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { BONUS_MS, MAX_BONUS } from './engine';
import type { FeelingMatchSettings, SetId } from './settings';

export const POINTS_PER_CORRECT = 50;
export const SET_MULTIPLIER: Record<SetId, number> = { basic: 1, wide: 1.2, subtle: 1.5 };
export const CHOICES_MULTIPLIER: Record<number, number> = { 3: 1, 4: 1.1, 6: 1.3 };
export const SHOW_MULTIPLIER: Record<number, number> = { 500: 1.2, 1000: 1.1, 2000: 1 };

export function difficultyMultiplier(s: FeelingMatchSettings): number {
  return Math.round(SET_MULTIPLIER[s.set] * (CHOICES_MULTIPLIER[s.choices] ?? 1) * (SHOW_MULTIPLIER[s.showMs] ?? 1) * 100) / 100;
}

/** Score = (50 per right match + speed bonus up to 25 each) × expressions × choices × show time. */
export function computeScore(settings: FeelingMatchSettings, input: { correct: number; bonus: number }): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Right matches', detail: `${input.correct} × ${POINTS_PER_CORRECT}`, points: input.correct * POINTS_PER_CORRECT }];
  if (input.bonus > 0) parts.push({ label: 'Speed bonus', detail: `up to ${MAX_BONUS} each`, points: input.bonus });
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Expressions × choices × show time', value: mult } : undefined);
}

export function score(settings: FeelingMatchSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), bonus: n('bonus') });
}

export function scoringRules(s: FeelingMatchSettings): string[] {
  return [
    `${POINTS_PER_CORRECT} points for each right match. A wrong pick scores nothing.`,
    `Speed bonus: up to ${MAX_BONUS} for a right match, falling evenly to 0 at ${BONUS_MS / 1000} s.`,
    `Expressions: basic ×${SET_MULTIPLIER.basic}, wide ×${SET_MULTIPLIER.wide}, subtle ×${SET_MULTIPLIER.subtle}. Choices: 3 ×${CHOICES_MULTIPLIER[3]}, 4 ×${CHOICES_MULTIPLIER[4]}, 6 ×${CHOICES_MULTIPLIER[6]}.`,
    `Show time: 2 s ×${SHOW_MULTIPLIER[2000]}, 1 s ×${SHOW_MULTIPLIER[1000]}, 0.5 s ×${SHOW_MULTIPLIER[500]}. Together this round: ×${difficultyMultiplier(s)}.`,
  ];
}
