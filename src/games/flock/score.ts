import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { DirectionCount, FlockSettings, Motion } from './settings';

export const POINTS_PER_CORRECT = 30;
export const WRONG_PENALTY = 30;
/** Smaller than a wrong answer, so waiting it out is never better than a guess you are sure of. */
export const MISS_PENALTY = 15;
/** Par median time of correct answers, ms. */
export const PAR_RT_MS = 650;

export const INCONGRUENT_MULTIPLIER: Record<number, number> = { 30: 0.9, 50: 1, 70: 1.15 };
export const MOTION_MULTIPLIER: Record<Motion, number> = { still: 1, moving: 1.2 };
export const DIRECTIONS_MULTIPLIER: Record<DirectionCount, number> = { 2: 1, 4: 1.15 };

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export interface FlockScoreInput {
  correct: number;
  wrong: number;
  misses: number;
  medianRtMs: number;
  won: boolean;
}

export function difficultyMultiplier(s: FlockSettings): number {
  const m = (INCONGRUENT_MULTIPLIER[s.incongruentPct] ?? 1) * (MOTION_MULTIPLIER[s.motion] ?? 1) * (DIRECTIONS_MULTIPLIER[s.directions] ?? 1);
  return Math.round(m * 100) / 100;
}

/**
 * Score = (30 × correct + speed bonus − 30 × wrong − 15 × missed) × difficulty.
 * Speed bonus = correct points × (650 − median time) / 650, between −50% and +100%, for a finished round.
 */
export function computeScore(settings: FlockSettings, input: FlockScoreInput): ScoreBreakdown {
  const base = input.correct * POINTS_PER_CORRECT;
  const parts: ScorePart[] = [{ label: 'Correct answers', detail: `${input.correct} × ${POINTS_PER_CORRECT}`, points: base }];
  if (input.won && input.correct > 0) {
    const ratio = clamp((PAR_RT_MS - input.medianRtMs) / PAR_RT_MS, -0.5, 1);
    parts.push({
      label: ratio >= 0 ? 'Speed bonus' : 'Slow penalty',
      detail: `median ${input.medianRtMs} ms vs par ${PAR_RT_MS} ms`,
      points: Math.round(base * ratio),
    });
  }
  if (input.wrong > 0) parts.push({ label: 'Wrong answers', detail: `${input.wrong} × −${WRONG_PENALTY}`, points: -input.wrong * WRONG_PENALTY });
  if (input.misses > 0) parts.push({ label: 'Too slow', detail: `${input.misses} × −${MISS_PENALTY}`, points: -input.misses * MISS_PENALTY });
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: FlockSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, {
    correct: n('correct'),
    wrong: n('wrong'),
    misses: n('misses'),
    medianRtMs: n('medianRtMs'),
    won: outcome.result === 'won',
  });
}

export function scoringRules(s: FlockSettings): string[] {
  return [
    `${POINTS_PER_CORRECT} points for each right answer: the way the middle arrow points.`,
    `Speed: par is a median of ${PAR_RT_MS} ms per right answer. Faster earns up to +100% of those points; slower costs up to −50%.`,
    `−${WRONG_PENALTY} for each wrong answer, and −${MISS_PENALTY} when the time runs out with no answer.`,
    `Difficulty multiplier: 70% mixed ×${INCONGRUENT_MULTIPLIER[70]}, 30% mixed ×${INCONGRUENT_MULTIPLIER[30]}; moving ×${MOTION_MULTIPLIER.moving}; 4 directions ×${DIRECTIONS_MULTIPLIER[4]} (this round: ×${difficultyMultiplier(s)}).`,
  ];
}
