import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import { TOLERANCE_MS, TOLERANCE_MULT, type BeatKeeperSettings } from './settings';

/** Score = Σ hit points (10 + up to 10 for timing) × timing-window multiplier. */
export function computeScore(settings: BeatKeeperSettings, input: { points: number; hits: number }): ScoreBreakdown {
  const value = TOLERANCE_MULT[settings.tolerance];
  return buildScore(
    [{ label: 'Notes hit', detail: `${input.hits} hits, 10–20 each by timing`, points: input.points }],
    value !== 1 ? { label: `${settings.tolerance} timing (±${TOLERANCE_MS[settings.tolerance]} ms)`, value } : undefined,
  );
}

export function score(settings: BeatKeeperSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { points: n('points'), hits: n('hits') });
}

export function scoringRules(s: BeatKeeperSettings): string[] {
  const tol = TOLERANCE_MS[s.tolerance];
  return [
    `A hit is the right pad within ±${tol} ms of where the note was due, counted from your first tap.`,
    `Each hit scores 10, + up to 10 more the closer it is: 20 at 0 ms, 15 at ${Math.round(tol / 2)} ms, 10 at ${tol} ms.`,
    `Timing multiplier: loose ×${TOLERANCE_MULT.loose}, normal ×${TOLERANCE_MULT.normal}, tight ×${TOLERANCE_MULT.tight}.`,
    'Longer rhythms have more notes to score.',
  ];
}
