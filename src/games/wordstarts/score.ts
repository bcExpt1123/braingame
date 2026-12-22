import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import type { WordStartsSettings } from './settings';

/** Score = Σ 10 × (letters − 2) over the words found. Repeats and rejected words score nothing. */
export function computeScore(input: { points: number; words: number }): ScoreBreakdown {
  return buildScore([{ label: 'Words', detail: `${input.words} words, 10 per letter beyond two`, points: input.points }]);
}

export function score(_settings: WordStartsSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore({ points: n('points'), words: n('words') });
}

export function scoringRules(_s: WordStartsSettings): string[] {
  return [
    'Each new word scores 10 per letter beyond two: 4 letters 20, 6 letters 40, 9 letters 70.',
    'Repeats, words that are too short and words not in the list score nothing (and cost nothing).',
  ];
}
