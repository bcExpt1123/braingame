import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { OddFeatureSettings } from './settings';

export const FIND_POINTS = 20;
export const MAX_SPEED_BONUS = 20;
export const WRONG_PENALTY = 10;

/** Speed bonus: all 20 for an instant find, falling evenly to 0 when the board's time runs out. */
export function speedBonus(ms: number, secondsPerBoard: number): number {
  return Math.max(0, Math.round(MAX_SPEED_BONUS * (1 - ms / (secondsPerBoard * 1000))));
}

/** Bigger boards and more features are harder: × (objects ÷ 11) × (features ÷ 3), to two decimals. */
export function difficulty(s: Pick<OddFeatureSettings, 'count' | 'features'>): number {
  return Math.round((s.count / 11) * (s.features / 3) * 100) / 100;
}

export function computeScore(settings: OddFeatureSettings, input: { found: number; speedBonus: number; wrongTaps: number }): ScoreBreakdown {
  const parts: ScorePart[] = [
    { label: 'Finds', detail: `${input.found} × ${FIND_POINTS}`, points: input.found * FIND_POINTS },
    { label: 'Speed bonus', detail: `up to ${MAX_SPEED_BONUS} per find`, points: input.speedBonus },
  ];
  if (input.wrongTaps > 0) parts.push({ label: 'Wrong taps', detail: `${input.wrongTaps} × −${WRONG_PENALTY}`, points: -input.wrongTaps * WRONG_PENALTY });
  const value = difficulty(settings);
  return buildScore(parts, value !== 1 ? { label: `${settings.count} objects, ${settings.features} features`, value } : undefined);
}

export function score(settings: OddFeatureSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { found: n('found'), speedBonus: n('speedBonus'), wrongTaps: n('wrongTaps') });
}

export function scoringRules(s: OddFeatureSettings): string[] {
  return [
    `${FIND_POINTS} per unique object found, + a speed bonus of up to ${MAX_SPEED_BONUS} that runs out with the board's ${s.secondsPerBoard} s.`,
    `−${WRONG_PENALTY} per tap on an object that has a twin.`,
    `Difficulty: × objects ÷ 11 × features ÷ 3 (this board ×${difficulty(s)}).`,
  ];
}
