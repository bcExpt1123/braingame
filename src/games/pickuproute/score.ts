import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { MapSize, PickupRouteSettings, Slack } from './settings';

export const PUZZLE_BASE = 40;
export const PER_ITEM = 15;
export const FUEL_LEFT_POINTS = 10;
export const RESET_PENALTY = 15;
export const SIZE_MULTIPLIER: Record<MapSize, number> = { small: 0.8, medium: 1, large: 1.25 };
export const SLACK_MULTIPLIER: Record<Slack, number> = { tight: 1.3, normal: 1, roomy: 0.8 };

export const puzzlePoints = (items: number) => PUZZLE_BASE + PER_ITEM * items;

export function settingsMultiplier(s: PickupRouteSettings): number {
  return Math.round(SIZE_MULTIPLIER[s.size] * SLACK_MULTIPLIER[s.slack] * 100) / 100;
}

export interface ScoreInput {
  solved: number;
  fuelLeft: number;
  resets: number;
}

export function computeScore(s: PickupRouteSettings, input: ScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Puzzles solved', detail: `${input.solved} × ${puzzlePoints(s.items)}`, points: input.solved * puzzlePoints(s.items) }];
  if (input.fuelLeft > 0) parts.push({ label: 'Fuel left', detail: `${input.fuelLeft} × ${FUEL_LEFT_POINTS}`, points: input.fuelLeft * FUEL_LEFT_POINTS });
  if (input.resets > 0) parts.push({ label: 'Restarts', detail: `${input.resets} × −${RESET_PENALTY}`, points: -input.resets * RESET_PENALTY });
  const m = settingsMultiplier(s);
  return buildScore(parts, m !== 1 ? { label: `${s.size} map · ${s.slack} fuel`, value: m } : undefined);
}

export function score(s: PickupRouteSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(s, { solved: n('solved'), fuelLeft: n('fuelLeft'), resets: n('resets') });
}

export function scoringRules(s: PickupRouteSettings): string[] {
  return [
    `${PUZZLE_BASE} + ${PER_ITEM} per item for each map cleared (${puzzlePoints(s.items)} with ${s.items} items).`,
    `${FUEL_LEFT_POINTS} for every unit of fuel left when the last item is home. The tightest budget is the shortest possible route, found by a solver.`,
    `−${RESET_PENALTY} each time you restart a map. Undo is free.`,
    `Map: small ×0.8, large ×1.25. Fuel: tight ×1.3, roomy ×0.8. Yours: ×${settingsMultiplier(s)}.`,
  ];
}
