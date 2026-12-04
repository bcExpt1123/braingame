import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { ShapeSeqSettings } from './settings';

/** A right answer earns BASE_POINTS + POINTS_PER_RULE × rules (60 / 80 / 100). */
export const BASE_POINTS = 40;
export const POINTS_PER_RULE = 20;
/** Most speed bonus for one right answer, for an instant answer; it falls to 0 at par. */
export const MAX_SPEED_BONUS = 30;
/** Par time for a right answer: PAR_BASE_MS + PAR_PER_RULE_MS × rules (7 / 10 / 13 s). */
export const PAR_BASE_MS = 4000;
export const PAR_PER_RULE_MS = 3000;
/** A wrong answer or a timeout. */
export const WRONG_PENALTY = 20;
export const TIME_LIMIT_MULTIPLIER: Record<number, number> = { 0: 1, 20: 1.1, 10: 1.25 };

export const parMs = (rules: number) => PAR_BASE_MS + PAR_PER_RULE_MS * rules;
export const answerPoints = (rules: number) => BASE_POINTS + POINTS_PER_RULE * rules;

/** Speed bonus for one right answer taking `rtMs`. */
export function speedBonus(rules: number, rtMs: number): number {
  const par = parMs(rules);
  return Math.round(MAX_SPEED_BONUS * Math.max(0, Math.min(1, (par - rtMs) / par)));
}

export interface ShapeSeqScoreInput {
  correct: number;
  /** Σ speedBonus over right answers. */
  speedPoints: number;
  /** Wrong answers and timeouts. */
  misses: number;
}

export function computeScore(settings: ShapeSeqSettings, input: ShapeSeqScoreInput): ScoreBreakdown {
  const each = answerPoints(settings.rules);
  const parts: ScorePart[] = [{ label: 'Right answers', detail: `${input.correct} × ${each}`, points: input.correct * each }];
  if (input.speedPoints > 0) {
    parts.push({ label: 'Speed bonus', detail: `up to ${MAX_SPEED_BONUS} per answer under ${parMs(settings.rules) / 1000} s`, points: input.speedPoints });
  }
  if (input.misses > 0) parts.push({ label: 'Misses', detail: `${input.misses} × −${WRONG_PENALTY}`, points: -input.misses * WRONG_PENALTY });
  const mult = TIME_LIMIT_MULTIPLIER[settings.timeLimit] ?? 1;
  return buildScore(parts, mult !== 1 ? { label: 'Time limit', value: mult } : undefined);
}

export function score(settings: ShapeSeqSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), speedPoints: n('speedPoints'), misses: n('wrong') + n('timeouts') });
}

export function scoringRules(s: ShapeSeqSettings): string[] {
  return [
    `A right answer earns ${BASE_POINTS} + ${POINTS_PER_RULE} per rule: ${answerPoints(s.rules)} with ${s.rules} ${s.rules === 1 ? 'rule' : 'rules'}.`,
    `Speed bonus: up to ${MAX_SPEED_BONUS} more per right answer, falling to 0 at ${parMs(s.rules) / 1000} s.`,
    `A wrong answer${s.timeLimit ? ' or running out of time' : ''} costs ${WRONG_PENALTY} points (the score never goes below 0). After every answer you see the rules.`,
    `Time limit: 20 s ×${TIME_LIMIT_MULTIPLIER[20]}, 10 s ×${TIME_LIMIT_MULTIPLIER[10]} (this game: ×${TIME_LIMIT_MULTIPLIER[s.timeLimit] ?? 1}).`,
  ];
}
