import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { POINTS_PER_LEVEL } from './engine';
import type { FallingSettings, OpSet, SpeedId } from './settings';

/** For an answer that matches no drop, so typing guesses is never free. */
export const WRONG_PENALTY = 10;

export const OPS_MULTIPLIER: Record<OpSet, number> = { add: 0.9, addsub: 1, muldiv: 1.15, mixed: 1.2 };
export const SPEED_MULTIPLIER: Record<SpeedId, number> = { slow: 0.8, normal: 1, fast: 1.25 };
/** Fewer lives, fewer second chances. */
export const LIVES_MULTIPLIER: Record<number, number> = { 1: 1.3, 3: 1, 5: 0.8 };

export interface FallingScoreInput {
  cleared: number;
  basePoints: number;
  earlyPoints: number;
  wrong: number;
}

export function difficultyMultiplier(s: FallingSettings): number {
  const m = (OPS_MULTIPLIER[s.ops] ?? 1) * (SPEED_MULTIPLIER[s.speed] ?? 1) * (LIVES_MULTIPLIER[s.lives] ?? 1);
  return Math.round(m * 100) / 100;
}

/** Score = (Σ 10 × level + early bonus − 10 × wrong answers) × difficulty. */
export function computeScore(settings: FallingSettings, input: FallingScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [
    { label: 'Drops cleared', detail: `${input.cleared} ${input.cleared === 1 ? 'drop' : 'drops'}, ${POINTS_PER_LEVEL} × level each`, points: input.basePoints },
  ];
  if (input.earlyPoints > 0) parts.push({ label: 'Cleared high up', detail: 'up to double for a drop cleared at the top', points: input.earlyPoints });
  if (input.wrong > 0) parts.push({ label: 'Wrong answers', detail: `${input.wrong} × −${WRONG_PENALTY}`, points: -input.wrong * WRONG_PENALTY });
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: FallingSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { cleared: n('cleared'), basePoints: n('basePoints'), earlyPoints: n('earlyPoints'), wrong: n('wrong') });
}

export function scoringRules(s: FallingSettings): string[] {
  return [
    `Each drop you clear is worth ${POINTS_PER_LEVEL} × its level. Clear it high up for up to the same again: a level-3 drop earns 60 at the very top and just over 30 right before it lands.`,
    `The level goes up every 4 drops cleared: drops fall faster, more fall at once and the numbers grow.`,
    `A drop that lands costs a life; the game ends when they run out. −${WRONG_PENALTY} for an answer that matches no drop.`,
    `Difficulty multiplier: all four operations ×${OPS_MULTIPLIER.mixed}, × ÷ ×${OPS_MULTIPLIER.muldiv}, + only ×${OPS_MULTIPLIER.add}; fast ×${SPEED_MULTIPLIER.fast}, slow ×${SPEED_MULTIPLIER.slow}; 1 life ×${LIVES_MULTIPLIER[1]}, 5 lives ×${LIVES_MULTIPLIER[5]} (this game: ×${difficultyMultiplier(s)}).`,
  ];
}
