import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { BASE_POINTS, MAX_SPEED_POINTS, SPEED_POINTS_NUMERATOR } from './engine';
import type { LookAwaySettings, Mode } from './settings';

export const WRONG_PENALTY = 10;
export const MODE_MULTIPLIER: Record<Mode, number> = { toward: 1, away: 1.2, mixed: 1.3 };

export function difficultyMultiplier(s: LookAwaySettings): number {
  return MODE_MULTIPLIER[s.mode] ?? 1;
}

export interface LookAwayScoreInput {
  correct: number;
  /** Sum of points for right answers (more at shorter display times). */
  correctPoints: number;
  wrong: number;
  timeouts: number;
}

/** Score = (sum over right answers of 10 + 2000 ÷ display ms (max 60) − 10 × wrong) × mode. */
export function computeScore(settings: LookAwaySettings, input: LookAwayScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Right answers', detail: `${input.correct}, scored by display time`, points: input.correctPoints }];
  if (input.wrong > 0) parts.push({ label: 'Wrong answers', detail: `${input.wrong} × −${WRONG_PENALTY}`, points: -input.wrong * WRONG_PENALTY });
  if (input.timeouts > 0) parts.push({ label: 'No answer', detail: `${input.timeouts} × 0`, points: 0 });
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Mode', value: mult } : undefined);
}

export function score(settings: LookAwaySettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), correctPoints: n('correctPoints'), wrong: n('wrong'), timeouts: n('timeouts') });
}

export function scoringRules(s: LookAwaySettings): string[] {
  return [
    `Each right answer scores ${BASE_POINTS} + ${SPEED_POINTS_NUMERATOR} ÷ the arrow's display time in ms (up to ${BASE_POINTS + MAX_SPEED_POINTS}): 14 at 500 ms, 30 at 100 ms, ${BASE_POINTS + MAX_SPEED_POINTS} at 40 ms or less.`,
    'The display time adapts: shorter after a right answer, longer after a wrong one or no answer. Toward and away keep their own times.',
    `A wrong answer costs ${WRONG_PENALTY}; no answer within 3 s scores 0.`,
    `Mode multiplier: toward ×${MODE_MULTIPLIER.toward}, away ×${MODE_MULTIPLIER.away}, mixed ×${MODE_MULTIPLIER.mixed} (this round: ×${difficultyMultiplier(s)}).`,
  ];
}
