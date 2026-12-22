import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import { pointsPerWord } from './engine';
import type { PhraseFlashSettings } from './settings';

/** Typing the phrase is harder than recognizing it among four. */
export const TYPE_MULTIPLIER = 1.25;

export function computeScore(settings: PhraseFlashSettings, input: { points: number; wordsRight: number }): ScoreBreakdown {
  return buildScore(
    [{ label: 'Words read', detail: `${input.wordsRight} words`, points: Math.max(0, Math.round(input.points)) }],
    settings.answer === 'type' ? { label: 'Typed answers', value: TYPE_MULTIPLIER } : undefined,
  );
}

export function score(settings: PhraseFlashSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { points: n('points'), wordsRight: n('wordsRight') });
}

export function scoringRules(s: PhraseFlashSettings): string[] {
  const p = (ms: number) => Math.round(pointsPerWord(ms));
  return [
    `Points for every word of the phrase read right, more at shorter flash times: ${p(1000)} a word at 1000 ms, ${p(500)} at 500 ms, ${p(200)} at 200 ms, ${p(100)} at 100 ms.`,
    s.answer === 'pick'
      ? 'Pick mode: the right phrase scores all its words; a wrong pick scores nothing.'
      : `Type mode: each word typed right and in order scores, even if the rest is wrong. ×${TYPE_MULTIPLIER} for typing.`,
    s.flashMs === 0
      ? 'Adaptive: each right answer makes the flash 15% shorter and two in a row add a word; a wrong answer makes the flash 20% longer and takes a word away.'
      : 'The flash time stays fixed; two right in a row add a word and a wrong answer takes one away.',
  ];
}
