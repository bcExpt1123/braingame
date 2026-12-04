import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { MAX_MULTIPLIER, POINTS_PER_CORRECT, STREAK_STEP } from './engine';
import type { ConflictRate, MeaningInkSettings } from './settings';

export const WRONG_PENALTY = 20;
/** More colors: more words to read and inks to tell apart. */
export const COLORS_MULTIPLIER: Record<number, number> = { 3: 0.9, 4: 1, 5: 1.05, 6: 1.1 };
/** More conflict: more cards where the right word pulls the wrong way. */
export const CONFLICT_MULTIPLIER: Record<ConflictRate, number> = { 25: 0.9, 50: 1, 75: 1.1 };

export interface MeaningInkScoreInput {
  correct: number;
  wrong: number;
  /** Points from right answers with their streak multipliers. */
  points: number;
}

export function perMinuteFactor(s: MeaningInkSettings): number {
  return 60 / s.durationSec;
}

export function difficultyMultiplier(s: MeaningInkSettings): number {
  return (COLORS_MULTIPLIER[s.colors] ?? 1) * (CONFLICT_MULTIPLIER[s.conflictPct] ?? 1);
}

/** Per-minute factor × difficulty, to two decimals. */
export function roundMultiplier(s: MeaningInkSettings): number {
  return Math.round(perMinuteFactor(s) * difficultyMultiplier(s) * 100) / 100;
}

function multiplierLabel(s: MeaningInkSettings): string {
  const bits: string[] = [];
  if (s.durationSec !== 60) bits.push(`per minute (${s.durationSec} s round)`);
  if ((COLORS_MULTIPLIER[s.colors] ?? 1) !== 1) bits.push(`${s.colors} colors ×${COLORS_MULTIPLIER[s.colors]}`);
  if ((CONFLICT_MULTIPLIER[s.conflictPct] ?? 1) !== 1) bits.push(`${s.conflictPct}% conflict ×${CONFLICT_MULTIPLIER[s.conflictPct]}`);
  return bits.join(' · ');
}

/**
 * Score = (10 × streak multiplier per right answer − 20 per wrong answer)
 *         × 60 / round length × colors multiplier × conflict multiplier.
 */
export function computeScore(settings: MeaningInkSettings, input: MeaningInkScoreInput): ScoreBreakdown {
  const base = input.correct * POINTS_PER_CORRECT;
  const parts: ScorePart[] = [{ label: 'Right answers', detail: `${input.correct} × ${POINTS_PER_CORRECT}`, points: base }];
  const bonus = Math.max(0, input.points - base);
  if (bonus > 0) parts.push({ label: 'Streak multiplier', detail: `up to ×${MAX_MULTIPLIER}`, points: bonus });
  if (input.wrong > 0) parts.push({ label: 'Wrong answers', detail: `${input.wrong} × −${WRONG_PENALTY}`, points: -input.wrong * WRONG_PENALTY });
  const mult = roundMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: multiplierLabel(settings), value: mult } : undefined);
}

export function score(settings: MeaningInkSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), wrong: n('wrong'), points: n('points') });
}

export function scoringRules(s: MeaningInkSettings): string[] {
  return [
    `${POINTS_PER_CORRECT} points for each right answer, times your streak multiplier.`,
    `Streak multiplier: ×1 for the first ${STREAK_STEP} right answers in a row, ×2 for the next ${STREAK_STEP}, and so on up to ×${MAX_MULTIPLIER}. A wrong answer sets it back to ×1.`,
    `−${WRONG_PENALTY} for each wrong answer.`,
    `Per minute: the total is scaled to a 60 s round (this round ×${Math.round(perMinuteFactor(s) * 100) / 100}).`,
    `Colors: 3 ×${COLORS_MULTIPLIER[3]}, 5 ×${COLORS_MULTIPLIER[5]}, 6 ×${COLORS_MULTIPLIER[6]}. Conflict: 25% ×${CONFLICT_MULTIPLIER[25]}, 75% ×${CONFLICT_MULTIPLIER[75]} (this round: ×${roundMultiplier(s)} in all).`,
  ];
}
