import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import { distanceLabel, type TightLettersSettings } from './settings';

export const DISTANCE_MULTIPLIER: Record<number, number> = { 0.3: 0.9, 0.45: 1, 0.6: 1.15 };

export function computeScore(settings: TightLettersSettings, input: { correct: number; correctPoints: number }): ScoreBreakdown {
  const m = DISTANCE_MULTIPLIER[settings.distance] ?? 1;
  return buildScore(
    [{ label: 'Right letters', detail: `${input.correct}, more for tighter spacing`, points: Math.max(0, input.correctPoints) }],
    m !== 1 ? { label: `${distanceLabel(settings.distance)} distance`, value: m } : undefined,
  );
}

export function score(settings: TightLettersSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), correctPoints: n('correctPoints') });
}

export function scoringRules(s: TightLettersSettings): string[] {
  return [
    'Each right middle letter scores 10 + 20 × (3 − the spacing in letter widths): 10 at 3 widths apart, 52 at the tightest (0.92).',
    'Two right in a row on a side move that side’s letters closer together; a miss spreads them out. Each side keeps its own spacing.',
    `Distance from the dot: near ×0.9, middle ×1, far ×1.15. Yours: ×${DISTANCE_MULTIPLIER[s.distance] ?? 1}.`,
    'The end shows the tightest spacing you read reliably on each side: at least 2 tries there with two thirds right.',
  ];
}
