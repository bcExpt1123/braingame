import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { RealWordSettings } from './settings';

export const POINTS_PER_RIGHT = 10;
/** More than a right answer earns, so guessing loses points. */
export const WRONG_PENALTY = 15;

/** Scales the round to a minute, to two decimals. */
export function perMinuteFactor(s: RealWordSettings): number {
  return Math.round((60 / s.durationSec) * 100) / 100;
}

/** Score = (10 per right answer − 15 per wrong answer) × 60 / round length. */
export function computeScore(settings: RealWordSettings, input: { correct: number; wrong: number }): ScoreBreakdown {
  const { correct, wrong } = input;
  const parts: ScorePart[] = [{ label: 'Right answers', detail: `${correct} × ${POINTS_PER_RIGHT}`, points: correct * POINTS_PER_RIGHT }];
  if (wrong > 0) parts.push({ label: 'Wrong answers', detail: `${wrong} × −${WRONG_PENALTY}`, points: -wrong * WRONG_PENALTY });
  const value = perMinuteFactor(settings);
  return buildScore(parts, value !== 1 ? { label: `per minute (${settings.durationSec} s round)`, value } : undefined);
}

export function score(settings: RealWordSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), wrong: n('wrong') });
}

export function scoringRules(s: RealWordSettings): string[] {
  return [
    `${POINTS_PER_RIGHT} points for each right answer.`,
    `−${WRONG_PENALTY} for each wrong answer, so guessing costs more than it earns.`,
    `Per minute: the total is scaled to a 60 s round (this round ×${perMinuteFactor(s)}).`,
  ];
}
