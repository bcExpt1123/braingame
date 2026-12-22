import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { MAX_MULTIPLIER, POINTS_PER_CORRECT, STREAK_STEP } from '../samelast/engine';
import type { GridSize, SamePlaceSettings } from './settings';

export const WRONG_PENALTY = 20;
export const GRID_MULTIPLIER: Record<GridSize, number> = { 2: 0.9, 3: 1, 4: 1.1 };
/** Changing shapes pull attention away from the place. */
export const DISTRACTOR_MULTIPLIER = 1.2;

export interface SamePlaceScoreInput {
  correct: number;
  wrong: number;
  /** Points from right answers with their streak multipliers. */
  points: number;
}

const round2 = (v: number) => Math.round(v * 100) / 100;

export const perMinuteFactor = (s: SamePlaceSettings) => 60 / s.durationSec;

/** Per-minute factor × grid × distractors, to two decimals. */
export function roundMultiplier(s: SamePlaceSettings): number {
  return round2(perMinuteFactor(s) * GRID_MULTIPLIER[s.grid] * (s.distractors ? DISTRACTOR_MULTIPLIER : 1));
}

function multiplierLabel(s: SamePlaceSettings): string {
  const bits: string[] = [];
  if (s.durationSec !== 60) bits.push(`per minute (${s.durationSec} s round)`);
  if (GRID_MULTIPLIER[s.grid] !== 1) bits.push(`${s.grid}×${s.grid} grid ×${GRID_MULTIPLIER[s.grid]}`);
  if (s.distractors) bits.push(`changing shapes ×${DISTRACTOR_MULTIPLIER}`);
  return bits.join(' · ');
}

/** Score = (10 × streak multiplier per right answer − 20 per wrong answer) × 60 / round length × grid × distractors. */
export function computeScore(settings: SamePlaceSettings, input: SamePlaceScoreInput): ScoreBreakdown {
  const base = input.correct * POINTS_PER_CORRECT;
  const parts: ScorePart[] = [{ label: 'Right answers', detail: `${input.correct} × ${POINTS_PER_CORRECT}`, points: base }];
  const bonus = Math.max(0, input.points - base);
  if (bonus > 0) parts.push({ label: 'Streak multiplier', detail: `up to ×${MAX_MULTIPLIER}`, points: bonus });
  if (input.wrong > 0) parts.push({ label: 'Wrong answers', detail: `${input.wrong} × −${WRONG_PENALTY}`, points: -input.wrong * WRONG_PENALTY });
  const mult = roundMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: multiplierLabel(settings), value: mult } : undefined);
}

export function score(settings: SamePlaceSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), wrong: n('wrong'), points: n('points') });
}

export function scoringRules(s: SamePlaceSettings): string[] {
  return [
    `${POINTS_PER_CORRECT} points for each right answer, times your streak multiplier.`,
    `Streak multiplier: ×1 for the first ${STREAK_STEP} right answers in a row, ×2 for the next ${STREAK_STEP}, and so on up to ×${MAX_MULTIPLIER}. A wrong answer sets it back to ×1.`,
    `−${WRONG_PENALTY} for each wrong answer.`,
    `Per minute: the total is scaled to a 60 s round (this round ×${round2(perMinuteFactor(s))}).`,
    `Grid: 2×2 ×${GRID_MULTIPLIER[2]}, 3×3 ×${GRID_MULTIPLIER[3]}, 4×4 ×${GRID_MULTIPLIER[4]}. Changing shapes: ×${DISTRACTOR_MULTIPLIER} (this round: ×${roundMultiplier(s)} in all).`,
  ];
}
