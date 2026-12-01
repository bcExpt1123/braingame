import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { StroopSettings } from './settings';

export const POINTS_PER_CORRECT = 50;
export const ERROR_PENALTY = 25;
/** Par mean reaction time for a correct answer, ms. */
export const PAR_RT_MS = 1000;
/** Interference at or above this earns no focus bonus; 0 ms earns the full bonus. */
export const INTERFERENCE_PAR_MS = 150;
export const FOCUS_POINTS_PER_TRIAL = 10;

export const COLOR_MULTIPLIER: Record<number, number> = { 3: 1, 4: 1.1, 5: 1.2, 6: 1.3 };
export const MISMATCH_MULTIPLIER: Record<number, number> = { 50: 1, 75: 1.15 };

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export interface StroopScoreInput {
  trials: number;
  correct: number;
  errors: number;
  meanRtMs: number;
  /** null when it could not be measured (no correct answer on one side). */
  interferenceMs: number | null;
  won: boolean;
}

/**
 * Score = (correct × 50 + speed bonus + focus bonus − errors × 25) × difficulty multiplier.
 * Speed bonus = correct points × (par − mean RT) / par, between −50% and +100%.
 * Focus bonus = trials × 10 × (150 − interference) / 150, between 0 and full.
 * Both bonuses need a finished round.
 */
export function computeScore(settings: StroopSettings, input: StroopScoreInput): ScoreBreakdown {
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
  if (input.won && input.interferenceMs != null) {
    const ratio = clamp((INTERFERENCE_PAR_MS - input.interferenceMs) / INTERFERENCE_PAR_MS, 0, 1);
    parts.push({
      label: 'Focus bonus',
      detail: `${input.interferenceMs >= 0 ? '+' : ''}${input.interferenceMs} ms on mismatches`,
      points: Math.round(input.trials * FOCUS_POINTS_PER_TRIAL * ratio),
    });
  }
  if (input.errors > 0) {
    parts.push({ label: 'Wrong answers', detail: `${input.errors} × −${ERROR_PENALTY}`, points: -input.errors * ERROR_PENALTY });
  }
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function difficultyMultiplier(s: StroopSettings): number {
  const m = (COLOR_MULTIPLIER[s.colors] ?? 1) * (MISMATCH_MULTIPLIER[s.mismatchPct] ?? 1);
  return Math.round(m * 100) / 100;
}

export function score(settings: StroopSettings, outcome: GameOutcome): ScoreBreakdown {
  const interference = outcome.stats.interferenceMs;
  return computeScore(settings, {
    trials: settings.trials,
    correct: Number(outcome.stats.correct ?? 0),
    errors: Number(outcome.stats.errors ?? 0),
    meanRtMs: Number(outcome.stats.meanRtMs ?? 0),
    interferenceMs: typeof interference === 'number' ? interference : null,
    won: outcome.result === 'won',
  });
}

export function scoringRules(s: StroopSettings): string[] {
  return [
    `${POINTS_PER_CORRECT} points per correct answer (up to ${s.trials * POINTS_PER_CORRECT} for this round).`,
    `Speed: par is an average of ${PAR_RT_MS} ms per correct answer. Faster earns up to +100% of those points; slower costs up to −50%.`,
    `Focus: up to ${s.trials * FOCUS_POINTS_PER_TRIAL} points when mismatched trials take you no longer than matching ones, dropping to 0 at ${INTERFERENCE_PAR_MS} ms extra.`,
    `Each wrong answer costs ${ERROR_PENALTY} points.`,
    `Difficulty multiplier: 4 colors ×${COLOR_MULTIPLIER[4]}, 5 ×${COLOR_MULTIPLIER[5]}, 6 ×${COLOR_MULTIPLIER[6]}; 75% mismatch ×${MISMATCH_MULTIPLIER[75]} (this round: ×${difficultyMultiplier(s)}).`,
  ];
}
