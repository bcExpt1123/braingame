import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import type { PitchSweepsSettings } from './settings';

export function computeScore(_settings: PitchSweepsSettings, input: { correct: number; points: number }): ScoreBreakdown {
  return buildScore([{ label: 'Right answers', detail: `${input.correct}, more at shorter sweeps`, points: input.points }]);
}

export function score(settings: PitchSweepsSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), points: n('points') });
}

export function scoringRules(_s: PitchSweepsSettings): string[] {
  return [
    'Each right answer scores 10 + 3000 ÷ the sweep length in ms: 30 at 150 ms, 50 at 75 ms, 110 at 30 ms.',
    'A right answer makes the next sweeps 15% shorter; a wrong answer or running out of time makes them 25% longer (20–500 ms) and scores nothing.',
    'The summary reports the sweep length you finished on.',
  ];
}
