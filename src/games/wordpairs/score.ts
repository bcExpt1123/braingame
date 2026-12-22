import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import type { WordPairsSettings } from './settings';

export const ANSWER_MULTIPLIER = { pick: 1, type: 1.5 } as const;

export function computeScore(settings: WordPairsSettings, input: { firstTry: number; laterPoints: number }): ScoreBreakdown {
  const first = Math.max(0, input.firstTry);
  return buildScore(
    [
      { label: 'Right the first time', detail: `${first} × 20`, points: first * 20 },
      { label: 'Right on a later try', detail: '10, 5 or 2 each', points: Math.max(0, input.laterPoints) },
    ],
    settings.answer === 'type' ? { label: 'Typed answers', value: ANSWER_MULTIPLIER.type } : undefined,
  );
}

export function score(settings: WordPairsSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { firstTry: n('firstTry'), laterPoints: n('laterPoints') });
}

export function scoringRules(s: WordPairsSettings): string[] {
  return [
    'Each question scores 20 if you get it right the first time, 10 on the second try, 5 on the third and 2 on the fourth.',
    'Missed pairs are shown again after each round and come back until you know them all; after four misses a pair is shown with its answer and scores nothing.',
    s.direction === 'both' ? 'Both ways: every pair is asked forward and backward, so there are twice as many questions.' : 'Forward: you see the first word of each pair and find the second.',
    s.answer === 'type' ? 'Typed answers ×1.5. One wrong letter is forgiven in words of five letters or more.' : 'Pick answers ×1. Typed answers score ×1.5.',
  ];
}
