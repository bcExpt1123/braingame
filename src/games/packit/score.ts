import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { FIT_POINTS, MAX_SPEED_BONUS, WRONG_PENALTY } from './engine';
import type { PackItSettings } from './settings';

export const SIZE_MULTIPLIER: Record<number, number> = { 3: 0.7, 4: 1, 5: 1.25, 6: 1.5 };

export interface PackItScoreInput {
  correct: number;
  wrong: number;
  speedBonus: number;
}

/** Score = (50 × right fits + speed bonus − 25 × wrong picks) × piece size. */
export function computeScore(settings: PackItSettings, input: PackItScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [
    { label: 'Right fits', detail: `${input.correct} × ${FIT_POINTS}`, points: input.correct * FIT_POINTS },
    { label: 'Speed bonus', detail: `up to ${MAX_SPEED_BONUS} per fit`, points: input.speedBonus },
  ];
  if (input.wrong > 0) parts.push({ label: 'Wrong picks', detail: `${input.wrong} × −${WRONG_PENALTY}`, points: -input.wrong * WRONG_PENALTY });
  const mult = SIZE_MULTIPLIER[settings.size] ?? 1;
  return buildScore(parts, mult !== 1 ? { label: `${settings.size}-square pieces`, value: mult } : undefined);
}

export function score(settings: PackItSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (key: string) => Number(outcome.stats[key] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), wrong: n('wrong'), speedBonus: n('speedBonus') });
}

export function scoringRules(s: PackItSettings): string[] {
  return [
    `${FIT_POINTS} points for each piece that fills the gap exactly.`,
    `Speed bonus: up to ${MAX_SPEED_BONUS} more per fit, less the longer you take (none at the ${s.puzzleSec} s limit).`,
    `−${WRONG_PENALTY} for a wrong pick. Running out of time scores nothing.`,
    `Piece size: 3 squares ×${SIZE_MULTIPLIER[3]}, 4 ×1, 5 ×${SIZE_MULTIPLIER[5]}, 6 ×${SIZE_MULTIPLIER[6]} (this round: ×${SIZE_MULTIPLIER[s.size] ?? 1}).`,
    s.flips ? 'Flips are on: a piece may be turned over, so its mirror image fits too.' : 'Flips are off: pieces only turn, so a mirror image does not fit.',
  ];
}
