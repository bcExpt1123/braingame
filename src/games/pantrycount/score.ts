import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import { SPEED_MULT, type PantryCountSettings } from './settings';

/** Points for one right count: 10 per move in the round + 25 per item type. */
export function pointsPerCount(s: Pick<PantryCountSettings, 'events' | 'types'>): number {
  return 10 * s.events + 25 * s.types;
}

/** Score = right counts × (10 × moves + 25 × item types), × speed multiplier. */
export function computeScore(settings: PantryCountSettings, correct: number): ScoreBreakdown {
  const per = pointsPerCount(settings);
  const value = SPEED_MULT[settings.speed];
  return buildScore(
    [{ label: 'Right counts', detail: `${correct} × ${per}`, points: correct * per }],
    value !== 1 ? { label: `${settings.speed} speed`, value } : undefined,
  );
}

export function score(settings: PantryCountSettings, outcome: GameOutcome): ScoreBreakdown {
  return computeScore(settings, Number(outcome.stats.correct ?? 0) || 0);
}

export function scoringRules(s: PantryCountSettings): string[] {
  return [
    `Each right count scores 10 per move in the round + 25 per item type: ${pointsPerCount(s)} with these settings.`,
    'A wrong count scores nothing, even when it is one off.',
    `Speed multiplier: slow ×${SPEED_MULT.slow}, normal ×${SPEED_MULT.normal}, fast ×${SPEED_MULT.fast}.`,
  ];
}
