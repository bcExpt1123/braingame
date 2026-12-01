import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { STREAK_STEP } from './engine';
import { modeName, type MathMode, type QuickMathSettings } from './settings';

/** Each correct answer is worth this × the level it was answered at. */
export const POINTS_PER_LEVEL = 10;
export const STREAK_BONUS = 25;
export const ERROR_PENALTY = 20;

export const MODE_MULTIPLIER: Record<MathMode, number> = { add: 1, sub: 1, mul: 1.1, div: 1.2, mixed: 1.2, missing: 1.3 };

export interface QuickMathScoreInput {
  levelSum: number;
  correct: number;
  errors: number;
  streakBonuses: number;
}

/**
 * Score = (Σ 10 × level of each correct answer + 25 per 5-in-a-row − 20 per wrong answer)
 *         × 60 / round length (so rounds of any length compare per minute) × mode multiplier.
 */
export function computeScore(settings: QuickMathSettings, input: QuickMathScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [
    {
      label: 'Correct answers',
      detail: `${input.correct} correct, ${POINTS_PER_LEVEL} × level each`,
      points: input.levelSum * POINTS_PER_LEVEL,
    },
  ];
  if (input.streakBonuses > 0) {
    parts.push({
      label: 'Streak bonus',
      detail: `${input.streakBonuses} × ${STREAK_STEP} in a row`,
      points: input.streakBonuses * STREAK_BONUS,
    });
  }
  if (input.errors > 0) {
    parts.push({ label: 'Wrong answers', detail: `${input.errors} × −${ERROR_PENALTY}`, points: -input.errors * ERROR_PENALTY });
  }
  const mult = roundMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: multiplierLabel(settings), value: mult } : undefined);
}

export function perMinuteFactor(s: QuickMathSettings): number {
  return 60 / s.durationSec;
}

/** Per-minute factor × mode multiplier, to two decimals. */
export function roundMultiplier(s: QuickMathSettings): number {
  return Math.round(perMinuteFactor(s) * MODE_MULTIPLIER[s.mode] * 100) / 100;
}

function multiplierLabel(s: QuickMathSettings): string {
  const bits: string[] = [];
  if (s.durationSec !== 60) bits.push(`per minute (${s.durationSec} s round)`);
  if (MODE_MULTIPLIER[s.mode] !== 1) bits.push(`${modeName(s.mode)} ×${MODE_MULTIPLIER[s.mode]}`);
  return bits.join(' · ');
}

export function score(settings: QuickMathSettings, outcome: GameOutcome): ScoreBreakdown {
  return computeScore(settings, {
    levelSum: Number(outcome.stats.levelSum ?? 0),
    correct: Number(outcome.stats.correct ?? 0),
    errors: Number(outcome.stats.errors ?? 0),
    streakBonuses: Number(outcome.stats.streakBonuses ?? 0),
  });
}

export function scoringRules(s: QuickMathSettings): string[] {
  return [
    `Each correct answer earns ${POINTS_PER_LEVEL} × its level. Problems get one level harder after every 4 correct answers (up to level 10).`,
    `Streak: +${STREAK_BONUS} every time you reach ${STREAK_STEP}, ${STREAK_STEP * 2}, ${STREAK_STEP * 3}… correct answers in a row.`,
    `Each wrong answer costs ${ERROR_PENALTY} points and ends the streak.`,
    `Per minute: the total is scaled to a 60 s round, so every round length compares fairly (this round ×${Math.round(perMinuteFactor(s) * 100) / 100}).`,
    `Mode multiplier: multiplication ×${MODE_MULTIPLIER.mul}, division ×${MODE_MULTIPLIER.div}, mixed ×${MODE_MULTIPLIER.mixed}, missing number ×${MODE_MULTIPLIER.missing} (this round: ×${roundMultiplier(s)} in all).`,
  ];
}
