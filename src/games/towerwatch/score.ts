import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { MAX_SPEED_BONUS, POINTS_FOUND, WRONG_PENALTY } from './engine';
import type { TowerWatchSettings } from './settings';

export const WINDOWS_MULTIPLIER: Record<number, number> = { 12: 0.8, 20: 1, 30: 1.25 };
/** A longer blank means holding the tower in mind for longer. */
export const BLANK_MULTIPLIER: Record<number, number> = { 200: 1, 500: 1.1, 1000: 1.2 };

export function difficultyMultiplier(s: TowerWatchSettings): number {
  return Math.round((WINDOWS_MULTIPLIER[s.windows] ?? 1) * (BLANK_MULTIPLIER[s.blankMs] ?? 1) * 100) / 100;
}

export interface TowerWatchScoreInput {
  found: number;
  speedBonus: number;
  wrongTaps: number;
}

/** Score = (50 per change found + speed bonus − 20 per wrong tap) × windows × blank. */
export function computeScore(settings: TowerWatchSettings, input: TowerWatchScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Changes found', detail: `${input.found} × ${POINTS_FOUND}`, points: input.found * POINTS_FOUND }];
  if (input.speedBonus > 0) parts.push({ label: 'Speed bonus', detail: `up to ${MAX_SPEED_BONUS} per find`, points: input.speedBonus });
  if (input.wrongTaps > 0) parts.push({ label: 'Wrong taps', detail: `${input.wrongTaps} × −${WRONG_PENALTY}`, points: -input.wrongTaps * WRONG_PENALTY });
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: `${settings.windows} windows · ${settings.blankMs} ms blank`, value: mult } : undefined);
}

export function score(settings: TowerWatchSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { found: n('found'), speedBonus: n('speedBonus'), wrongTaps: n('wrongTaps') });
}

export function scoringRules(s: TowerWatchSettings): string[] {
  return [
    `${POINTS_FOUND} points for each changed window found.`,
    `Speed bonus: up to ${MAX_SPEED_BONUS} more, falling evenly to 0 at the time limit (${s.limitSec} s).`,
    `−${WRONG_PENALTY} for each wrong window tapped (once per window). Running out of time scores nothing.`,
    `Difficulty: 12 windows ×${WINDOWS_MULTIPLIER[12]}, 30 ×${WINDOWS_MULTIPLIER[30]}; blank 500 ms ×${BLANK_MULTIPLIER[500]}, 1000 ms ×${BLANK_MULTIPLIER[1000]} (this round: ×${difficultyMultiplier(s)}).`,
  ];
}
