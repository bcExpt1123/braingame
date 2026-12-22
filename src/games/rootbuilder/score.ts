import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import type { RootBuilderSettings } from './settings';

/** Score = Σ (5 per letter + 15 per affix) over the words built. */
export function computeScore(input: { points: number; words: number }): ScoreBreakdown {
  return buildScore([{ label: 'Words built', detail: `${input.words} words, 5 per letter + 15 per affix`, points: input.points }]);
}

export function score(_settings: RootBuilderSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore({ points: n('points'), words: n('words') });
}

export function scoringRules(_s: RootBuilderSettings): string[] {
  return [
    'Each new word scores 5 per letter + 15 per affix used: “helper” 30 + 15 = 45, “unhelpful” 45 + 30 = 75.',
    'The root on its own, repeats and words not built from the set score nothing (and cost nothing).',
  ];
}
