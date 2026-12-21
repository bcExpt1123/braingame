import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { DOWN_MIN_ERRORS, TARGETS_PER_BLOCK, UP_MAX_ERRORS } from './engine';
import { PACES, paceOf, type ListenBackSettings, type PaceId } from './settings';

/** Points per hit, times the N of its block. */
export const POINTS_PER_HIT = 20;
/** Points lost per false alarm, times the N of its block. Equal to a hit, so pressing on every card never pays. */
export const FALSE_ALARM_PENALTY = 20;
export const PACE_MULTIPLIER: Record<PaceId, number> = { slow: 0.9, normal: 1, fast: 1.2 };

export interface ListenBackScoreInput {
  hits: number;
  falseAlarms: number;
  /** Σ N over all hits / false alarms. */
  hitLevels: number;
  falseAlarmLevels: number;
}

/** Score = (20 × Σ N over hits − 20 × Σ N over false alarms) × pace multiplier, like N-Back. */
export function computeScore(settings: ListenBackSettings, input: ListenBackScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [
    { label: 'Matches caught', detail: `${input.hits} hits, ${POINTS_PER_HIT} × N each`, points: input.hitLevels * POINTS_PER_HIT },
  ];
  if (input.falseAlarms > 0) {
    parts.push({
      label: 'False alarms',
      detail: `${input.falseAlarms} × −${FALSE_ALARM_PENALTY} × N`,
      points: -input.falseAlarmLevels * FALSE_ALARM_PENALTY,
    });
  }
  const mult = PACE_MULTIPLIER[settings.pace] ?? 1;
  return buildScore(parts, mult !== 1 ? { label: `${paceOf(settings.pace).label} pace`, value: mult } : undefined);
}

export function score(settings: ListenBackSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, {
    hits: n('hits'),
    falseAlarms: n('falseAlarms'),
    hitLevels: n('hitLevels'),
    falseAlarmLevels: n('falseAlarmLevels'),
  });
}

export function scoringRules(s: ListenBackSettings): string[] {
  const paces = PACES.filter((p) => PACE_MULTIPLIER[p.id] !== 1)
    .map((p) => `${p.label.toLowerCase()} ×${PACE_MULTIPLIER[p.id]}`)
    .join(', ');
  return [
    `Each block has ${TARGETS_PER_BLOCK} matches. Catching one earns ${POINTS_PER_HIT} × N points (${POINTS_PER_HIT * s.startN} at ${s.startN}-back), so higher levels are worth more.`,
    `Pressing when it is not a match costs ${FALSE_ALARM_PENALTY} × N points. A missed match earns nothing.`,
    s.adaptive
      ? `N goes up after a block with ${UP_MAX_ERRORS} or fewer errors and down after one with ${DOWN_MIN_ERRORS} or more (misses and false alarms both count).`
      : 'N stays the same for the whole round (adaptive is off).',
    `Pace multiplier: ${paces} (this round: ×${PACE_MULTIPLIER[s.pace]}).`,
  ];
}
