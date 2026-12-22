import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import { BOTH_BONUS } from './engine';
import type { NumberPyramidSettings } from './settings';

export const ROW_TIME_MULTIPLIER: Record<number, number> = { 150: 1.3, 250: 1.15, 400: 1, 600: 0.85 };

export function computeScore(settings: NumberPyramidSettings, input: { endPoints: number; bothRows: number; ends: number }): ScoreBreakdown {
  const m = ROW_TIME_MULTIPLIER[settings.rowMs] ?? 1;
  return buildScore(
    [
      { label: 'Ends read', detail: `${input.ends} ends, more for wider rows`, points: Math.max(0, input.endPoints) },
      { label: 'Both ends right', detail: `${input.bothRows} × ${BOTH_BONUS}`, points: Math.max(0, input.bothRows) * BOTH_BONUS },
    ],
    m !== 1 ? { label: `${settings.rowMs} ms a row`, value: m } : undefined,
  );
}

export function score(settings: NumberPyramidSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { endPoints: n('endPoints'), bothRows: n('bothRows'), ends: n('ends') });
}

export function scoringRules(s: NumberPyramidSettings): string[] {
  return [
    'Each end you read right scores 5, plus 1 for every 4 letter widths between the two ends, so the wide rows at the bottom count most.',
    `Both ends of a row right: +${BOTH_BONUS} more.`,
    `Time per row: 150 ms ×1.3, 250 ms ×1.15, 400 ms ×1, 600 ms ×0.85. Yours: ×${ROW_TIME_MULTIPLIER[s.rowMs] ?? 1}.`,
    'The end screen shows the widest row you read with both ends right.',
  ];
}
