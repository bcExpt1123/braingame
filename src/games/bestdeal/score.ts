import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { BASE_MS, MAX_SPEED_BONUS, MS_PER_ITEM, POINTS_CORRECT } from './engine';
import type { BestDealSettings, Closeness, Kind } from './settings';

export const CLOSENESS_MULTIPLIER: Record<Closeness, number> = { easy: 0.8, normal: 1, hard: 1.3 };
/** Adding prices with decimals is harder than adding coins. */
export const KIND_MULTIPLIER: Record<Kind, number> = { coins: 1, tags: 1.1, mixed: 1.1 };
export const THREE_GROUPS_MULTIPLIER = 1.2;

export function difficultyMultiplier(s: BestDealSettings): number {
  return Math.round((CLOSENESS_MULTIPLIER[s.closeness] ?? 1) * (KIND_MULTIPLIER[s.kind] ?? 1) * (s.groups === 3 ? THREE_GROUPS_MULTIPLIER : 1) * 100) / 100;
}

export interface BestDealScoreInput {
  correct: number;
  speedBonus: number;
}

/** Score = (50 per right pick + speed bonus) × closeness × kind × groups. */
export function computeScore(settings: BestDealSettings, input: BestDealScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Right picks', detail: `${input.correct} × ${POINTS_CORRECT}`, points: input.correct * POINTS_CORRECT }];
  if (input.speedBonus > 0) parts.push({ label: 'Speed bonus', detail: `up to ${MAX_SPEED_BONUS} per pick`, points: input.speedBonus });
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: BestDealSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), speedBonus: n('speedBonus') });
}

export function scoringRules(s: BestDealSettings): string[] {
  const limit = (BASE_MS + MS_PER_ITEM * s.groups * s.items) / 1000;
  return [
    `${POINTS_CORRECT} points for each right pick.`,
    `Speed bonus: up to ${MAX_SPEED_BONUS} more for a right pick, falling evenly to 0 at the time limit (${BASE_MS / 1000} s + ${MS_PER_ITEM / 1000} s per item: ${limit} s this round).`,
    'A wrong pick or running out of time scores nothing.',
    `Difficulty: easy ×${CLOSENESS_MULTIPLIER.easy}, hard ×${CLOSENESS_MULTIPLIER.hard}; price tags or mixed ×${KIND_MULTIPLIER.tags}; three groups ×${THREE_GROUPS_MULTIPLIER} (this round: ×${difficultyMultiplier(s)}).`,
  ];
}
