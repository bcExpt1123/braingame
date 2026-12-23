import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { CardSpeed, RememberToSettings } from './settings';

export const ON_TIME_POINTS = 50;
export const CARD_POINTS = 2;
export const FALSE_ALARM_PENALTY = 15;
export const SPEED_MULTIPLIER: Record<CardSpeed, number> = { slow: 0.9, normal: 1, fast: 1.15 };

export interface ScoreInput {
  onTime: number;
  cardsRight: number;
  falseAlarms: number;
}

export function computeScore(s: RememberToSettings, input: ScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [
    { label: 'Reminders on time', detail: `${input.onTime} × ${ON_TIME_POINTS}`, points: input.onTime * ON_TIME_POINTS },
    { label: 'Cards sorted right', detail: `${input.cardsRight} × ${CARD_POINTS}`, points: input.cardsRight * CARD_POINTS },
  ];
  if (input.falseAlarms > 0) parts.push({ label: 'False alarms', detail: `${input.falseAlarms} × −${FALSE_ALARM_PENALTY}`, points: -input.falseAlarms * FALSE_ALARM_PENALTY });
  const m = SPEED_MULTIPLIER[s.speed];
  return buildScore(parts, m !== 1 ? { label: `${s.speed} cards`, value: m } : undefined);
}

export function score(s: RememberToSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(s, { onTime: n('onTime'), cardsRight: n('cardsRight'), falseAlarms: n('falseAlarms') });
}

export function scoringRules(s: RememberToSettings): string[] {
  return [
    `${ON_TIME_POINTS} for each reminder done on time. A card reminder comes up twice; it counts while its card shows and 1.5 s after. A time reminder counts from 5 s before its time to 10 s after.`,
    `${CARD_POINTS} for each card sorted right.`,
    `−${FALSE_ALARM_PENALTY} for each reminder key pressed at the wrong time (or a second time).`,
    `Opening the clock costs nothing; it is only logged. Card speed: slow ×0.9, fast ×1.15. Yours: ×${SPEED_MULTIPLIER[s.speed]}.`,
  ];
}
