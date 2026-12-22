import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import type { RingReaderSettings } from './settings';

export const LETTERS_MULTIPLIER: Record<number, number> = { 4: 0.9, 5: 0.95, 6: 1, 8: 1.15 };

export function computeScore(settings: RingReaderSettings, input: { correct: number; correctPoints: number }): ScoreBreakdown {
  const m = LETTERS_MULTIPLIER[settings.letters] ?? 1;
  return buildScore(
    [{ label: 'Right letters', detail: `${input.correct}, more for wider rings`, points: Math.max(0, input.correctPoints) }],
    m !== 1 ? { label: `${settings.letters} letters in the ring`, value: m } : undefined,
  );
}

export function score(settings: RingReaderSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), correctPoints: n('correctPoints') });
}

export function scoringRules(s: RingReaderSettings): string[] {
  return [
    'Each right letter scores 10 + 40 × the ring’s radius as a share of the half width: 16 for the closest ring, 42 for the widest.',
    'Two right in a row make the ring wider; a miss brings it closer. Wrong answers cost nothing, but they shrink the ring.',
    `Letters in the ring: 4 ×0.9, 5 ×0.95, 6 ×1, 8 ×1.15. Yours: ×${LETTERS_MULTIPLIER[s.letters] ?? 1}.`,
    'The end shows the widest ring you read reliably in each direction: at least 2 tries there with two thirds right.',
  ];
}
