import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { POINTS_BY_LENGTH } from '../anagram/rules';
import type { Duration, GridSize, LetterGrabSettings, MinLength } from './settings';

/** Bonus points per percent of the grid's words found. */
export const COVERAGE_POINTS = 5;
/** Less time is harder. */
export const DURATION_MULTIPLIER: Record<Duration, number> = { 60: 1.3, 90: 1.15, 120: 1, 180: 0.85 };
/** A 5×5 grid holds about twice the words, so each is easier to come by. */
export const SIZE_MULTIPLIER: Record<GridSize, number> = { 4: 1, 5: 0.9 };
/** Only 5+ letter words count. */
export const MIN_LENGTH_MULTIPLIER: Record<MinLength, number> = { 4: 1, 5: 1.1 };

export interface LetterGrabScoreInput {
  found: number;
  /** Points by word length, summed. */
  points: number;
  /** Percent of the grid's words found. */
  coverage: number;
}

export function difficultyMultiplier(s: LetterGrabSettings): number {
  const m = (DURATION_MULTIPLIER[s.durationSec] ?? 1) * (SIZE_MULTIPLIER[s.size] ?? 1) * (MIN_LENGTH_MULTIPLIER[s.minLength] ?? 1);
  return Math.round(m * 100) / 100;
}

function multiplierLabel(s: LetterGrabSettings): string {
  const bits: string[] = [];
  if ((DURATION_MULTIPLIER[s.durationSec] ?? 1) !== 1) bits.push(`${s.durationSec} s ×${DURATION_MULTIPLIER[s.durationSec]}`);
  if ((SIZE_MULTIPLIER[s.size] ?? 1) !== 1) bits.push(`${s.size}×${s.size} ×${SIZE_MULTIPLIER[s.size]}`);
  if ((MIN_LENGTH_MULTIPLIER[s.minLength] ?? 1) !== 1) bits.push(`${s.minLength}+ letters ×${MIN_LENGTH_MULTIPLIER[s.minLength]}`);
  return bits.join(' · ');
}

/** Score = (points by word length + 5 per percent of the grid's words found) × difficulty. */
export function computeScore(settings: LetterGrabSettings, input: LetterGrabScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Words', detail: `${input.found} found`, points: input.points }];
  if (input.coverage > 0) parts.push({ label: 'Coverage bonus', detail: `${input.coverage}% × ${COVERAGE_POINTS}`, points: input.coverage * COVERAGE_POINTS });
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: multiplierLabel(settings), value: mult } : undefined);
}

export function score(settings: LetterGrabSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { found: n('found'), points: n('points'), coverage: n('coverage') });
}

export function scoringRules(s: LetterGrabSettings): string[] {
  const byLength = Object.entries(POINTS_BY_LENGTH)
    .filter(([len]) => Number(len) >= s.minLength)
    .map(([len, p]) => `${len} letters ${p}`)
    .join(', ');
  return [
    `Points by word length: ${byLength}.`,
    `Coverage bonus: ${COVERAGE_POINTS} points for each percent of the grid's words you find (all of them: +${100 * COVERAGE_POINTS}).`,
    `Repeats, words not in the list and words that are too short score nothing and cost nothing.`,
    `Time: 60 s ×${DURATION_MULTIPLIER[60]}, 90 s ×${DURATION_MULTIPLIER[90]}, 180 s ×${DURATION_MULTIPLIER[180]}. 5×5 grid ×${SIZE_MULTIPLIER[5]}. 5+ letters ×${MIN_LENGTH_MULTIPLIER[5]} (this round: ×${difficultyMultiplier(s)} in all).`,
  ];
}
