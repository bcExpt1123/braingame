import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { HINT_COST, MAX_WORD_LENGTH, POINTS_BY_LENGTH, SOLVED_PER_STEP } from './rules';
import type { AnagramSettings } from './settings';

export interface AnagramScoreInput {
  solved: number;
  /** Sum of the length points of solved words. */
  lengthPoints: number;
  hints: number;
}

/**
 * Score = (Σ points for each solved word by its length − 10 per hint)
 *         × 60 / round length, so rounds of any length compare per minute.
 */
export function computeScore(settings: AnagramSettings, input: AnagramScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [
    { label: 'Words solved', detail: `${input.solved} word${input.solved === 1 ? '' : 's'}, by length`, points: input.lengthPoints },
  ];
  if (input.hints > 0) {
    parts.push({ label: 'Hints', detail: `${input.hints} × −${HINT_COST}`, points: -input.hints * HINT_COST });
  }
  const mult = perMinuteFactor(settings);
  return buildScore(parts, mult !== 1 ? { label: `per minute (${settings.durationSec} s round)`, value: mult } : undefined);
}

export function perMinuteFactor(s: AnagramSettings): number {
  return Math.round((60 / s.durationSec) * 100) / 100;
}

export function score(settings: AnagramSettings, outcome: GameOutcome): ScoreBreakdown {
  return computeScore(settings, {
    solved: Number(outcome.stats.solved ?? 0),
    lengthPoints: Number(outcome.stats.lengthPoints ?? 0),
    hints: Number(outcome.stats.hints ?? 0),
  });
}

export function scoringRules(s: AnagramSettings): string[] {
  const table = Object.entries(POINTS_BY_LENGTH)
    .map(([len, pts]) => `${len} letters ${pts}`)
    .join(', ');
  return [
    `Each solved word earns points by its length: ${table}.`,
    `Words get one letter longer after every ${SOLVED_PER_STEP} solved words (up to ${MAX_WORD_LENGTH}). Any word from the list made of the same letters counts.`,
    `Each hint reveals the next letter and costs ${HINT_COST} points, even if you then skip the word.`,
    'Skipping a word and wrong tries cost nothing but time.',
    `Per minute: the total is scaled to a 60 s round, so every round length compares fairly (this round ×${perMinuteFactor(s)}).`,
  ];
}
