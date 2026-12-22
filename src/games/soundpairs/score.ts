import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { PAIR_POINTS, parFlips, UNDER_PAR_POINTS } from './engine';
import { pairCount, type SoundPairsSettings } from './settings';

export interface SoundPairsScoreInput {
  pairs: number;
  flips: number;
  won: boolean;
}

/** Score = 50 per pair + 10 per flip under par (par = 4 flips per pair), for a finished board. */
export function computeScore(settings: SoundPairsSettings, input: SoundPairsScoreInput): ScoreBreakdown {
  const par = parFlips(pairCount(settings.grid));
  const parts: ScorePart[] = [{ label: 'Pairs found', detail: `${input.pairs} × ${PAIR_POINTS}`, points: input.pairs * PAIR_POINTS }];
  if (input.won) {
    const under = Math.max(0, par - input.flips);
    parts.push({ label: 'Efficiency bonus', detail: `${input.flips} flips vs par ${par}`, points: under * UNDER_PAR_POINTS });
  }
  return buildScore(parts);
}

export function score(settings: SoundPairsSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { pairs: n('pairs'), flips: n('flips'), won: outcome.result === 'won' });
}

export function scoringRules(s: SoundPairsSettings): string[] {
  const par = parFlips(pairCount(s.grid));
  return [
    `${PAIR_POINTS} points for each pair of matching sounds.`,
    `Efficiency bonus on a finished board: ${UNDER_PAR_POINTS} points for every flip under par. Par is 4 flips per pair (${par} on this grid).`,
    'Tapping a card that is already face up plays its sound again and does not count as a flip.',
  ];
}
