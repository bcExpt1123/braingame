import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { MAX_MULTIPLIER, POINTS_PER_CORRECT, STREAK_STEP } from './engine';
import type { MatchBackSettings, SetSize } from './settings';

export const WRONG_PENALTY = 20;
/** More faces: cards are harder to tell apart and hold in mind. */
export const SET_MULTIPLIER: Record<SetSize, number> = { 4: 0.9, 6: 1, 8: 1.1 };

export interface MatchBackScoreInput {
  correct: number;
  wrong: number;
  /** Points from right answers with their streak multipliers. */
  points: number;
}

export function perMinuteFactor(s: MatchBackSettings): number {
  return 60 / s.durationSec;
}

/** Per-minute factor × card-set multiplier, to two decimals. */
export function roundMultiplier(s: MatchBackSettings): number {
  return Math.round(perMinuteFactor(s) * (SET_MULTIPLIER[s.setSize] ?? 1) * 100) / 100;
}

function multiplierLabel(s: MatchBackSettings): string {
  const bits: string[] = [];
  if (s.durationSec !== 60) bits.push(`per minute (${s.durationSec} s round)`);
  if ((SET_MULTIPLIER[s.setSize] ?? 1) !== 1) bits.push(`${s.setSize} cards ×${SET_MULTIPLIER[s.setSize]}`);
  return bits.join(' · ');
}

/**
 * Score = (10 × streak multiplier per right answer − 20 per wrong answer)
 *         × 60 / round length × card-set multiplier.
 */
export function computeScore(settings: MatchBackSettings, input: MatchBackScoreInput): ScoreBreakdown {
  const base = input.correct * POINTS_PER_CORRECT;
  const parts: ScorePart[] = [{ label: 'Right answers', detail: `${input.correct} × ${POINTS_PER_CORRECT}`, points: base }];
  const bonus = Math.max(0, input.points - base);
  if (bonus > 0) parts.push({ label: 'Streak multiplier', detail: `up to ×${MAX_MULTIPLIER}`, points: bonus });
  if (input.wrong > 0) parts.push({ label: 'Wrong answers', detail: `${input.wrong} × −${WRONG_PENALTY}`, points: -input.wrong * WRONG_PENALTY });
  const mult = roundMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: multiplierLabel(settings), value: mult } : undefined);
}

export function score(settings: MatchBackSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), wrong: n('wrong'), points: n('points') });
}

export function scoringRules(s: MatchBackSettings): string[] {
  return [
    `${POINTS_PER_CORRECT} points for each right answer, times your streak multiplier.`,
    `Streak multiplier: ×1 for the first ${STREAK_STEP} right answers in a row, ×2 for the next ${STREAK_STEP}, and so on up to ×${MAX_MULTIPLIER}. A wrong answer sets it back to ×1.`,
    `−${WRONG_PENALTY} for each wrong answer.`,
    `Per minute: the total is scaled to a 60 s round (this round ×${Math.round(perMinuteFactor(s) * 100) / 100}).`,
    `Cards: 8 ×${SET_MULTIPLIER[8]}, 4 ×${SET_MULTIPLIER[4]} (this round: ×${roundMultiplier(s)} in all).`,
  ];
}
