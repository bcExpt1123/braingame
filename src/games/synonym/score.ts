import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { MAX_SPEED_BONUS, POINTS_CORRECT, WRONG_PENALTY } from './engine';
import type { SynonymSettings } from './settings';

/** More options, more traps to rule out. */
export const OPTIONS_MULTIPLIER: Record<number, number> = { 3: 0.9, 4: 1, 5: 1.15 };

export function difficultyMultiplier(s: SynonymSettings): number {
  return OPTIONS_MULTIPLIER[s.options] ?? 1;
}

export interface SynonymScoreInput {
  correct: number;
  wrong: number;
  speedBonus: number;
}

/** Score = (50 per right answer + speed bonus − 20 per wrong answer) × options multiplier. */
export function computeScore(settings: SynonymSettings, input: SynonymScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Right answers', detail: `${input.correct} × ${POINTS_CORRECT}`, points: input.correct * POINTS_CORRECT }];
  if (input.speedBonus > 0) parts.push({ label: 'Speed bonus', detail: `up to ${MAX_SPEED_BONUS} per answer`, points: input.speedBonus });
  if (input.wrong > 0) parts.push({ label: 'Wrong answers', detail: `${input.wrong} × −${WRONG_PENALTY}`, points: -input.wrong * WRONG_PENALTY });
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: `${settings.options} options`, value: mult } : undefined);
}

export function score(settings: SynonymSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), wrong: n('wrong'), speedBonus: n('speedBonus') });
}

export function scoringRules(s: SynonymSettings): string[] {
  return [
    `${POINTS_CORRECT} points for each right answer.`,
    `Speed bonus: up to ${MAX_SPEED_BONUS} more for a right answer, falling evenly to 0 at the time limit (${s.questionSec} s).`,
    `−${WRONG_PENALTY} for each wrong answer. Running out of time scores nothing.`,
    `Options: 3 ×${OPTIONS_MULTIPLIER[3]}, 4 ×1, 5 ×${OPTIONS_MULTIPLIER[5]} (this round: ×${difficultyMultiplier(s)}).`,
  ];
}
