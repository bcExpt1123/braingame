import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { SPEED_MULT, type CollisionSettings } from './settings';

export const EXIT_POINTS = 10;
export const COLLISION_PENALTY = 25;

/** Score = (10 per walker that reaches its exit − 25 per collision) × speed multiplier. */
export function computeScore(settings: CollisionSettings, input: { exits: number; collisions: number }): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Walkers out safely', detail: `${input.exits} × ${EXIT_POINTS}`, points: input.exits * EXIT_POINTS }];
  if (input.collisions > 0) parts.push({ label: 'Collisions', detail: `${input.collisions} × −${COLLISION_PENALTY}`, points: -input.collisions * COLLISION_PENALTY });
  const value = SPEED_MULT[settings.speed];
  return buildScore(parts, value !== 1 ? { label: `${settings.speed} walkers`, value } : undefined);
}

export function score(settings: CollisionSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { exits: n('exits'), collisions: n('collisions') });
}

export function scoringRules(_s: CollisionSettings): string[] {
  return [
    `${EXIT_POINTS} points for each walker that reaches its exit.`,
    `−${COLLISION_PENALTY} for each collision (two walkers bumping counts once; both leave the board).`,
    `Speed multiplier: slow ×${SPEED_MULT.slow}, normal ×${SPEED_MULT.normal}, fast ×${SPEED_MULT.fast}.`,
    'Pausing walkers is free: tap as often as you like.',
  ];
}
