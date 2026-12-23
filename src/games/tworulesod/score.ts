import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { MISS_PENALTY, POINTS_PER_CORRECT, STREAK_BONUS, WRONG_PENALTY } from '../tworules/score';
import { STREAK_STEP } from './engine';
import type { TwoRulesOverdriveSettings } from './settings';

export { MISS_PENALTY, POINTS_PER_CORRECT, STREAK_BONUS, WRONG_PENALTY };

/** Hidden rules: you have to keep all four questions in mind. */
export const HIDDEN_MULTIPLIER = 1.25;

export const perMinuteFactor = (s: TwoRulesOverdriveSettings) => 60 / s.durationSec;

export function roundMultiplier(s: TwoRulesOverdriveSettings): number {
  return Math.round(perMinuteFactor(s) * (s.showRules ? 1 : HIDDEN_MULTIPLIER) * 100) / 100;
}

function multiplierLabel(s: TwoRulesOverdriveSettings): string {
  const bits: string[] = [];
  if (s.durationSec !== 60) bits.push(`per minute (${s.durationSec} s round)`);
  if (!s.showRules) bits.push(`rules hidden ×${HIDDEN_MULTIPLIER}`);
  return bits.join(' · ');
}

export interface OverdriveScoreInput {
  correct: number;
  wrong: number;
  misses: number;
  streakBonuses: number;
}

/** Score = (30 per right answer + 20 per 5 in a row − 30 per wrong answer − 15 per miss) × 60 / round length [× 1.25 with rules hidden]. */
export function computeScore(settings: TwoRulesOverdriveSettings, input: OverdriveScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Right answers', detail: `${input.correct} × ${POINTS_PER_CORRECT}`, points: input.correct * POINTS_PER_CORRECT }];
  if (input.streakBonuses > 0) parts.push({ label: 'Streak bonus', detail: `${input.streakBonuses} × ${STREAK_STEP} in a row`, points: input.streakBonuses * STREAK_BONUS });
  if (input.wrong > 0) parts.push({ label: 'Wrong answers', detail: `${input.wrong} × −${WRONG_PENALTY}`, points: -input.wrong * WRONG_PENALTY });
  if (input.misses > 0) parts.push({ label: 'Too slow', detail: `${input.misses} × −${MISS_PENALTY}`, points: -input.misses * MISS_PENALTY });
  const mult = roundMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: multiplierLabel(settings), value: mult } : undefined);
}

export function score(settings: TwoRulesOverdriveSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), wrong: n('wrong'), misses: n('misses'), streakBonuses: n('streakBonuses') });
}

export function scoringRules(s: TwoRulesOverdriveSettings): string[] {
  return [
    `${POINTS_PER_CORRECT} points for each right answer.`,
    `Streak: +${STREAK_BONUS} every time you reach ${STREAK_STEP}, ${STREAK_STEP * 2}, ${STREAK_STEP * 3}… right answers in a row.`,
    `−${WRONG_PENALTY} for each wrong answer, and −${MISS_PENALTY} when a card's 3 s run out with no answer.`,
    `Speed shows in how many cards you answer. The total is scaled to a 60 s round (this round ×${Math.round(perMinuteFactor(s) * 100) / 100}).`,
    `Rules hidden while playing: ×${HIDDEN_MULTIPLIER} (this round: ×${roundMultiplier(s)} in all).`,
  ];
}
