import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { MAX_MULTIPLIER, POINTS_PER_CORRECT, STREAK_STEP } from './engine';
import type { SameLastOverdriveSettings, SymbolCount } from './settings';

export const WRONG_PENALTY = 20;
/** More symbols: fewer accidental repeats to lean on and more look-alikes to tell apart. */
export const SYMBOLS_MULTIPLIER: Record<SymbolCount, number> = { 4: 0.9, 5: 1, 6: 1.1 };

export interface OverdriveScoreInput {
  correct: number;
  /** Wrong answers and misses together. */
  wrong: number;
  points: number;
}

export const perMinuteFactor = (s: SameLastOverdriveSettings) => 60 / s.durationSec;

export function roundMultiplier(s: SameLastOverdriveSettings): number {
  return Math.round(perMinuteFactor(s) * (SYMBOLS_MULTIPLIER[s.symbols] ?? 1) * 100) / 100;
}

function multiplierLabel(s: SameLastOverdriveSettings): string {
  const bits: string[] = [];
  if (s.durationSec !== 60) bits.push(`per minute (${s.durationSec} s round)`);
  if ((SYMBOLS_MULTIPLIER[s.symbols] ?? 1) !== 1) bits.push(`${s.symbols} symbols ×${SYMBOLS_MULTIPLIER[s.symbols]}`);
  return bits.join(' · ');
}

/** Score = (15 × streak multiplier per right answer − 20 per wrong answer or miss) × 60 / round length × symbol-set multiplier. */
export function computeScore(settings: SameLastOverdriveSettings, input: OverdriveScoreInput): ScoreBreakdown {
  const base = input.correct * POINTS_PER_CORRECT;
  const parts: ScorePart[] = [{ label: 'Right answers', detail: `${input.correct} × ${POINTS_PER_CORRECT}`, points: base }];
  const bonus = Math.max(0, input.points - base);
  if (bonus > 0) parts.push({ label: 'Streak multiplier', detail: `up to ×${MAX_MULTIPLIER}`, points: bonus });
  if (input.wrong > 0) parts.push({ label: 'Wrong or missed', detail: `${input.wrong} × −${WRONG_PENALTY}`, points: -input.wrong * WRONG_PENALTY });
  const mult = roundMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: multiplierLabel(settings), value: mult } : undefined);
}

export function score(settings: SameLastOverdriveSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), wrong: n('wrong') + n('missed'), points: n('points') });
}

export function scoringRules(s: SameLastOverdriveSettings): string[] {
  return [
    `${POINTS_PER_CORRECT} points for each right answer, times your streak multiplier.`,
    `Streak multiplier: ×1 for the first ${STREAK_STEP} right answers in a row, ×2 for the next ${STREAK_STEP}, and so on up to ×${MAX_MULTIPLIER}. A wrong answer or a miss sets it back to ×1.`,
    `−${WRONG_PENALTY} for each wrong answer, and for each symbol left unanswered for 2 s.`,
    `Per minute: the total is scaled to a 60 s round (this round ×${Math.round(perMinuteFactor(s) * 100) / 100}).`,
    `Symbols: 4 ×${SYMBOLS_MULTIPLIER[4]}, 5 ×1, 6 ×${SYMBOLS_MULTIPLIER[6]} (this round: ×${roundMultiplier(s)} in all).`,
  ];
}
