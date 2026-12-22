import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import { FALSE_ALARM_PENALTY } from './engine';
import type { BothSidesSettings } from './settings';

export const SPEED_MULTIPLIER: Record<number, number> = { 1000: 0.85, 750: 1, 520: 1.2 };

export function computeScore(settings: BothSidesSettings, input: { hitPoints: number; hits: number; falseAlarms: number }): ScoreBreakdown {
  const m = SPEED_MULTIPLIER[settings.changeMs] ?? 1;
  return buildScore(
    [
      { label: 'Matches caught', detail: `${input.hits}, more for wider gaps`, points: Math.max(0, input.hitPoints) },
      { label: 'False alarms', detail: `${input.falseAlarms} × −${FALSE_ALARM_PENALTY}`, points: -Math.max(0, input.falseAlarms) * FALSE_ALARM_PENALTY },
    ],
    m !== 1 ? { label: `${settings.changeMs === 520 ? 'Fast' : 'Slow'} changes`, value: m } : undefined,
  );
}

export function score(settings: BothSidesSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { hitPoints: n('hitPoints'), hits: n('hits'), falseAlarms: n('falseAlarms') });
}

export function scoringRules(s: BothSidesSettings): string[] {
  return [
    'Each match you catch scores 10, plus up to 18 more the wider apart the shapes are.',
    `Each press when they don’t match costs ${FALSE_ALARM_PENALTY}. The total never goes below 0.`,
    'Two catches in a row move the shapes further apart; a missed match brings them closer.',
    `Change speed: slow ×0.85, medium ×1, fast ×1.2. Yours: ×${SPEED_MULTIPLIER[s.changeMs] ?? 1}.`,
  ];
}
