import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { MAX_MULTIPLIER, POINTS_PER_CORRECT, STREAK_STEP } from './engine';
import type { ColorCount, MatchBackOverdriveSettings, PictureCount } from './settings';

export const WRONG_PENALTY = 20;
export const PICTURE_MULTIPLIER: Record<PictureCount, number> = { 4: 0.9, 6: 1, 8: 1.1 };
export const COLOR_MULTIPLIER: Record<ColorCount, number> = { 4: 0.9, 5: 1, 6: 1.1 };

export const perMinuteFactor = (s: MatchBackOverdriveSettings) => 60 / s.durationSec;
const setFactor = (s: MatchBackOverdriveSettings) => (PICTURE_MULTIPLIER[s.pictures] ?? 1) * (COLOR_MULTIPLIER[s.colors] ?? 1);

export function roundMultiplier(s: MatchBackOverdriveSettings): number {
  return Math.round(perMinuteFactor(s) * setFactor(s) * 100) / 100;
}

function multiplierLabel(s: MatchBackOverdriveSettings): string {
  const bits: string[] = [];
  if (s.durationSec !== 60) bits.push(`per minute (${s.durationSec} s round)`);
  if (PICTURE_MULTIPLIER[s.pictures] !== 1) bits.push(`${s.pictures} pictures ×${PICTURE_MULTIPLIER[s.pictures]}`);
  if (COLOR_MULTIPLIER[s.colors] !== 1) bits.push(`${s.colors} colors ×${COLOR_MULTIPLIER[s.colors]}`);
  return bits.join(' · ');
}

/** Score = (15 × streak multiplier per right answer − 20 per wrong answer) × 60 / round length × picture and color multipliers. */
export function computeScore(settings: MatchBackOverdriveSettings, input: { correct: number; wrong: number; points: number }): ScoreBreakdown {
  const base = input.correct * POINTS_PER_CORRECT;
  const parts: ScorePart[] = [{ label: 'Right answers', detail: `${input.correct} × ${POINTS_PER_CORRECT}`, points: base }];
  const bonus = Math.max(0, input.points - base);
  if (bonus > 0) parts.push({ label: 'Streak multiplier', detail: `up to ×${MAX_MULTIPLIER}`, points: bonus });
  if (input.wrong > 0) parts.push({ label: 'Wrong answers', detail: `${input.wrong} × −${WRONG_PENALTY}`, points: -input.wrong * WRONG_PENALTY });
  const mult = roundMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: multiplierLabel(settings), value: mult } : undefined);
}

export function score(settings: MatchBackOverdriveSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), wrong: n('wrong'), points: n('points') });
}

export function scoringRules(s: MatchBackOverdriveSettings): string[] {
  return [
    `${POINTS_PER_CORRECT} points for each right answer, times your streak multiplier.`,
    `Streak multiplier: ×1 for the first ${STREAK_STEP} right answers in a row, ×2 for the next ${STREAK_STEP}, and so on up to ×${MAX_MULTIPLIER}. A wrong answer sets it back to ×1.`,
    `−${WRONG_PENALTY} for each wrong answer.`,
    `Per minute: the total is scaled to a 60 s round (this round ×${Math.round(perMinuteFactor(s) * 100) / 100}).`,
    `Pictures: 4 ×0.9, 6 ×1, 8 ×1.1. Colors: 4 ×0.9, 5 ×1, 6 ×1.1. This round: ×${roundMultiplier(s)} in all.`,
  ];
}
