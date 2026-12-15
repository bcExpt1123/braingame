import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { HITS_PER_LEVEL } from './engine';
import type { SizeId, TargetTapSettings } from './settings';

export const POINTS_PER_HIT = 20;
/** Most extra points for a hit dead in the center (scaled by how close to the center it was). */
export const CENTER_POINTS = 10;
/** Per level above 1 at the highest level reached. */
export const LEVEL_POINTS = 30;
export const DECOY_PENALTY = 30;
export const EMPTY_PENALTY = 5;
export const EXPIRED_PENALTY = 5;

export const SIZE_MULTIPLIER: Record<SizeId, number> = { large: 1, medium: 1.15, small: 1.3 };
export const DECOY_MULTIPLIER = 1.1;

export function difficultyMultiplier(s: TargetTapSettings): number {
  const m = (SIZE_MULTIPLIER[s.size] ?? 1) * (s.decoys ? DECOY_MULTIPLIER : 1);
  return Math.round(m * 100) / 100;
}

export interface TargetTapScoreInput {
  hits: number;
  /** Mean closeness to the center, percent. */
  centerPct: number;
  peakLevel: number;
  decoyHits: number;
  emptyTaps: number;
  expired: number;
}

/**
 * Score = (20 × hits + center bonus + 30 × (peak level − 1) − 30 × decoys − 5 × empty taps − 5 × expired) × difficulty.
 * Center bonus = 10 × hits × average closeness to the center.
 */
export function computeScore(settings: TargetTapSettings, input: TargetTapScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Hits', detail: `${input.hits} × ${POINTS_PER_HIT}`, points: input.hits * POINTS_PER_HIT }];
  if (input.hits > 0) {
    parts.push({
      label: 'Center bonus',
      detail: `${input.hits} × ${CENTER_POINTS} × ${input.centerPct}% on center`,
      points: Math.round((input.hits * CENTER_POINTS * input.centerPct) / 100),
    });
  }
  if (input.peakLevel > 1) {
    parts.push({ label: 'Level bonus', detail: `reached level ${input.peakLevel}`, points: (input.peakLevel - 1) * LEVEL_POINTS });
  }
  if (input.decoyHits > 0) {
    parts.push({ label: 'Decoys hit', detail: `${input.decoyHits} × −${DECOY_PENALTY}`, points: -input.decoyHits * DECOY_PENALTY });
  }
  if (input.emptyTaps > 0) {
    parts.push({ label: 'Missed taps', detail: `${input.emptyTaps} × −${EMPTY_PENALTY}`, points: -input.emptyTaps * EMPTY_PENALTY });
  }
  if (input.expired > 0) {
    parts.push({ label: 'Targets let go', detail: `${input.expired} × −${EXPIRED_PENALTY}`, points: -input.expired * EXPIRED_PENALTY });
  }
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: TargetTapSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, {
    hits: n('hits'),
    centerPct: n('centerPct'),
    peakLevel: Math.max(1, n('peakLevel')),
    decoyHits: n('decoyHits'),
    emptyTaps: n('emptyTaps'),
    expired: n('expired'),
  });
}

export function scoringRules(s: TargetTapSettings): string[] {
  return [
    `${POINTS_PER_HIT} points per target hit, plus up to ${CENTER_POINTS} more for hitting it dead center.`,
    `Every ${HITS_PER_LEVEL} hits in a row raise the level: targets get smaller, shorter-lived and farther apart. Letting one shrink away lowers it. ${LEVEL_POINTS} points per level above 1 at your highest level.`,
    `A decoy (red ✕) costs ${DECOY_PENALTY}; a tap that hits nothing costs ${EMPTY_PENALTY}; a target that shrinks away costs ${EXPIRED_PENALTY}.`,
    `Difficulty multiplier: medium ×${SIZE_MULTIPLIER.medium}, small ×${SIZE_MULTIPLIER.small}; decoys ×${DECOY_MULTIPLIER} (this round: ×${difficultyMultiplier(s)}).`,
  ];
}
