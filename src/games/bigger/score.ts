import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { STREAK_STEP } from './engine';
import { opSetName, type BiggerSettings, type NumberRange, type OpSet } from './settings';

export const POINTS_PER_CORRECT = 20;
export const STREAK_BONUS = 25;
export const WRONG_PENALTY = 20;

export const OPS_MULTIPLIER: Record<OpSet, number> = { addsub: 1, muldiv: 1.1, all: 1.2 };
export const RANGE_MULTIPLIER: Record<NumberRange, number> = { small: 0.8, medium: 1, large: 1.3 };
/** A third answer to rule out. */
export const EQUAL_MULTIPLIER = 1.1;

export interface BiggerScoreInput {
  correct: number;
  wrong: number;
  streakBonuses: number;
}

export function perMinuteFactor(s: BiggerSettings): number {
  return 60 / s.durationSec;
}

export function difficultyMultiplier(s: BiggerSettings): number {
  return Math.round((OPS_MULTIPLIER[s.ops] ?? 1) * (RANGE_MULTIPLIER[s.range] ?? 1) * (s.allowEqual ? EQUAL_MULTIPLIER : 1) * 100) / 100;
}

/** Per-minute factor × difficulty, to two decimals. */
export function roundMultiplier(s: BiggerSettings): number {
  return Math.round(perMinuteFactor(s) * difficultyMultiplier(s) * 100) / 100;
}

function multiplierLabel(s: BiggerSettings): string {
  const bits: string[] = [];
  if (s.durationSec !== 60) bits.push(`per minute (${s.durationSec} s round)`);
  if (difficultyMultiplier(s) !== 1) bits.push(`difficulty ×${difficultyMultiplier(s)}`);
  return bits.join(' · ');
}

/**
 * Score = (20 per right answer + 25 per 5 in a row − 20 per wrong answer)
 *         × 60 / round length × difficulty (operations × number range × Equal).
 */
export function computeScore(settings: BiggerSettings, input: BiggerScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Right answers', detail: `${input.correct} × ${POINTS_PER_CORRECT}`, points: input.correct * POINTS_PER_CORRECT }];
  if (input.streakBonuses > 0) parts.push({ label: 'Streak bonus', detail: `${input.streakBonuses} × ${STREAK_STEP} in a row`, points: input.streakBonuses * STREAK_BONUS });
  if (input.wrong > 0) parts.push({ label: 'Wrong answers', detail: `${input.wrong} × −${WRONG_PENALTY}`, points: -input.wrong * WRONG_PENALTY });
  const mult = roundMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: multiplierLabel(settings), value: mult } : undefined);
}

export function score(settings: BiggerSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), wrong: n('wrong'), streakBonuses: n('streakBonuses') });
}

export function scoringRules(s: BiggerSettings): string[] {
  return [
    `${POINTS_PER_CORRECT} points for each right answer.`,
    `Streak: +${STREAK_BONUS} every time you reach ${STREAK_STEP}, ${STREAK_STEP * 2}, ${STREAK_STEP * 3}… right answers in a row.`,
    `−${WRONG_PENALTY} for each wrong answer, which also ends the streak.`,
    `Per minute: the total is scaled to a 60 s round (this round ×${Math.round(perMinuteFactor(s) * 100) / 100}).`,
    `Difficulty: ${opSetName('muldiv')} ×${OPS_MULTIPLIER.muldiv}, all four ×${OPS_MULTIPLIER.all}; small numbers ×${RANGE_MULTIPLIER.small}, large ×${RANGE_MULTIPLIER.large}; Equal on ×${EQUAL_MULTIPLIER} (this round: ×${roundMultiplier(s)} in all).`,
  ];
}
