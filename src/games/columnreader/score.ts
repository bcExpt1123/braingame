import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import { MAX_WIDTH, paceOf, type ColumnReaderSettings } from './settings';

/** Points per word of column width. */
export const POINTS_PER_WORD = 50;

export function computeScore(settings: ColumnReaderSettings, input: { width: number; right: number; questions: number }): ScoreBreakdown {
  const width = Math.min(MAX_WIDTH, Math.max(0, input.width));
  const share = input.questions > 0 ? Math.min(1, Math.max(0, input.right / input.questions)) : 0;
  const pace = paceOf(settings.pace);
  return buildScore(
    [
      {
        label: 'Reading',
        detail: `${POINTS_PER_WORD} × ${width} words per line × ${input.right}/${input.questions} right`,
        points: Math.round(POINTS_PER_WORD * width * share),
      },
    ],
    pace.multiplier !== 1 ? { label: `${pace.label} pace`, value: pace.multiplier } : undefined,
  );
}

export function score(settings: ColumnReaderSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { width: n('width'), right: n('right'), questions: n('questions') });
}

export function scoringRules(s: ColumnReaderSettings): string[] {
  const pace = paceOf(s.pace);
  return [
    `Score = ${POINTS_PER_WORD} × your average words per line × the share of questions right × the pace multiplier. 4 words per line with 8 of 9 right at a steady pace scores 178.`,
    `Pace: relaxed ×0.8 (1.5 s a line), steady ×1 (1.1 s), brisk ×1.25 (0.8 s). Yours: ${pace.label.toLowerCase()}.`,
    s.adaptive
      ? `Adaptive width: all questions right → one word wider (up to ${MAX_WIDTH}); one wrong → same width; more wrong → one word narrower.`
      : 'The width stays the same for every passage.',
    'The end screen shows your widest column with at least two of three questions right.',
  ];
}
