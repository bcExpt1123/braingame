import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import { MAX_WPM } from './engine';
import type { WordStreamSettings } from './settings';

export function computeScore(input: { wpm: number; right: number; questions: number }): ScoreBreakdown {
  const wpm = Math.min(MAX_WPM, Math.max(0, input.wpm));
  const share = input.questions > 0 ? Math.min(1, Math.max(0, input.right / input.questions)) : 0;
  return buildScore([
    {
      label: 'Reading',
      detail: `${Math.round(wpm)} wpm × ${input.right}/${input.questions} right`,
      points: Math.round(wpm * share),
    },
  ]);
}

export function score(_settings: WordStreamSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore({ wpm: n('wpm'), right: n('right'), questions: n('questions') });
}

export function scoringRules(s: WordStreamSettings): string[] {
  return [
    'Score = your average speed in words per minute × the share of questions you got right. 300 wpm with 8 of 9 right scores 267; 600 wpm with 3 of 9 right scores only 200.',
    'Your speed is the stream’s speed for each passage. Long words and the ends of sentences stay up a little longer, but the whole passage always takes its set time.',
    s.adaptive
      ? 'Adaptive speed: all questions right → one step faster; one wrong → same speed; more wrong → one step slower.'
      : 'The speed stays the same for every passage.',
    'The end screen shows your fastest speed with at least two of three questions right.',
  ];
}
