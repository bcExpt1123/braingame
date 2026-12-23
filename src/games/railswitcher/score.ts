import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { RailSwitcherSettings, TrainSpeed } from './settings';

export const DELIVER_POINTS = 20;
export const WRONG_PENALTY = 10;
export const STATION_MULTIPLIER: Record<number, number> = { 3: 0.8, 4: 0.9, 5: 1, 6: 1.15, 7: 1.3, 8: 1.45 };
export const SPEED_MULTIPLIER: Record<TrainSpeed, number> = { slow: 0.85, normal: 1, fast: 1.2 };

export function settingsMultiplier(s: RailSwitcherSettings): number {
  return Math.round((STATION_MULTIPLIER[s.stations] ?? 1) * SPEED_MULTIPLIER[s.speed] * 100) / 100;
}

export function computeScore(s: RailSwitcherSettings, input: { delivered: number; wrong: number }): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Trains home', detail: `${input.delivered} × ${DELIVER_POINTS}`, points: input.delivered * DELIVER_POINTS }];
  if (input.wrong > 0) parts.push({ label: 'Wrong station', detail: `${input.wrong} × −${WRONG_PENALTY}`, points: -input.wrong * WRONG_PENALTY });
  const m = settingsMultiplier(s);
  return buildScore(parts, m !== 1 ? { label: `${s.stations} stations · ${s.speed} trains`, value: m } : undefined);
}

export function score(s: RailSwitcherSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(s, { delivered: n('delivered'), wrong: n('wrong') });
}

export function scoringRules(s: RailSwitcherSettings): string[] {
  return [
    `${DELIVER_POINTS} for each train that reaches the station of its color.`,
    `−${WRONG_PENALTY} for each train that ends up at another station. Trains still running when time is up don't count either way.`,
    `Stations: 3 ×0.8 … 8 ×1.45. Speed: slow ×0.85, fast ×1.2. Yours: ×${settingsMultiplier(s)}.`,
  ];
}
