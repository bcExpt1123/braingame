import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { angleModeName, type RotationSettings } from './settings';

export const POINTS_PER_CORRECT = 50;
/** As much as a right answer earns: with only two choices, guessing would otherwise pay. */
export const ERROR_PENALTY = 50;
/** Par mean reaction time for a correct answer, ms. */
export const PAR_RT_MS = 2500;

export const CELL_MULTIPLIER: Record<number, number> = { 5: 1, 6: 1.1, 7: 1.2, 8: 1.3 };
export const ANGLE_MULTIPLIER: Record<string, number> = { right: 1, any: 1.2 };

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export interface RotationScoreInput {
  correct: number;
  errors: number;
  meanRtMs: number;
  won: boolean;
}

/**
 * Score = (correct × 50 + speed bonus − errors × 50) × difficulty multiplier.
 * Speed bonus = correct points × (par − mean RT) / par, between −50% and +100%, for a finished round only.
 * The total never goes below zero.
 */
export function computeScore(settings: RotationSettings, input: RotationScoreInput): ScoreBreakdown {
  const base = input.correct * POINTS_PER_CORRECT;
  const parts: ScorePart[] = [{ label: 'Correct answers', detail: `${input.correct} × ${POINTS_PER_CORRECT}`, points: base }];
  if (input.won && input.correct > 0) {
    const ratio = clamp((PAR_RT_MS - input.meanRtMs) / PAR_RT_MS, -0.5, 1);
    parts.push({
      label: ratio >= 0 ? 'Speed bonus' : 'Slow penalty',
      detail: `avg ${input.meanRtMs} ms vs par ${PAR_RT_MS} ms`,
      points: Math.round(base * ratio),
    });
  }
  if (input.errors > 0) {
    parts.push({ label: 'Wrong answers', detail: `${input.errors} × −${ERROR_PENALTY}`, points: -input.errors * ERROR_PENALTY });
  }
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function difficultyMultiplier(s: RotationSettings): number {
  const m = (CELL_MULTIPLIER[s.cells] ?? 1) * (ANGLE_MULTIPLIER[s.angles] ?? 1);
  return Math.round(m * 100) / 100;
}

export function score(settings: RotationSettings, outcome: GameOutcome): ScoreBreakdown {
  return computeScore(settings, {
    correct: Number(outcome.stats.correct ?? 0),
    errors: Number(outcome.stats.errors ?? 0),
    meanRtMs: Number(outcome.stats.meanRtMs ?? 0),
    won: outcome.result === 'won',
  });
}

export function scoringRules(s: RotationSettings): string[] {
  return [
    `${POINTS_PER_CORRECT} points per correct answer (up to ${s.trials * POINTS_PER_CORRECT} for this round).`,
    `Speed: par is an average of ${PAR_RT_MS / 1000} s per correct answer. Faster earns up to +100% of those points; slower costs up to −50%.`,
    `Each wrong answer costs ${ERROR_PENALTY} points, as much as a right one earns, so guessing does not pay. The total never drops below zero.`,
    `Difficulty multiplier: 6 squares ×${CELL_MULTIPLIER[6]}, 7 ×${CELL_MULTIPLIER[7]}, 8 ×${CELL_MULTIPLIER[8]}; any angle ×${ANGLE_MULTIPLIER.any} (this round, ${s.cells} squares at ${angleModeName(s.angles)}: ×${difficultyMultiplier(s)}).`,
  ];
}
