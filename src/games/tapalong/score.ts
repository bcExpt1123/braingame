import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import { TOLERANCE_MS, TOLERANCE_MULT, type TapAlongSettings } from './settings';

/** Score = Σ note points (10 + up to 10 for timing) × timing-window multiplier. */
export function computeScore(settings: TapAlongSettings, input: { points: number; hits: number }): ScoreBreakdown {
  const value = TOLERANCE_MULT[settings.tolerance];
  return buildScore(
    [{ label: 'Notes in rhythm', detail: `${input.hits} notes, 10–20 each by timing`, points: input.points }],
    value !== 1 ? { label: `${settings.tolerance} timing (±${TOLERANCE_MS[settings.tolerance]} ms)`, value } : undefined,
  );
}

export function score(settings: TapAlongSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { points: n('points'), hits: n('hits') });
}

export function scoringRules(s: TapAlongSettings): string[] {
  const tol = TOLERANCE_MS[s.tolerance];
  return [
    `Each gap between your taps is compared with the gap between the notes. A note counts when its gap is within ±${tol} ms (or 15% of a long gap).`,
    'Each note that counts scores 10, + up to 10 more the closer its gap is. The first note scores 10 when tapped.',
    `Timing multiplier: loose ×${TOLERANCE_MULT.loose}, normal ×${TOLERANCE_MULT.normal}, tight ×${TOLERANCE_MULT.tight}.`,
    'A melody tapped back in full makes the next one a note longer, so there is more to score.',
  ];
}
