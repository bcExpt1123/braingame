import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import { MAX_WPM } from './engine';
import type { PacerSettings } from './settings';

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

export function score(_settings: PacerSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore({ wpm: n('wpm'), right: n('right'), questions: n('questions') });
}

export function scoringRules(s: PacerSettings): string[] {
  return [
    'Score = your average words per minute × the share of questions you got right. 250 wpm with 8 of 9 right scores 222.',
    s.guide === 'free'
      ? `Free reading: your speed is measured from when the passage shows until you press Done (counted up to ${MAX_WPM} wpm). Use it as your baseline.`
      : 'Guided: your speed is the pacer’s speed for each passage. The passage is hidden when the pacer reaches the end.',
    s.adaptive && s.guide !== 'free'
      ? 'Adaptive speed: all questions right → one step faster; one wrong → same speed; more wrong → one step slower.'
      : 'The speed stays the same for every passage.',
  ];
}
