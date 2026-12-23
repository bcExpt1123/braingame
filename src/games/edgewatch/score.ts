import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { FAST_RT_MS, LIGHT_WINDOW_MS, SEEN_POINTS, SPEED_BONUS } from './engine';
import type { Brightness, CenterLevel, Distance, EdgeWatchSettings } from './settings';

export const FALSE_ALARM_PENALTY = 15;
export const BRIGHTNESS_MULTIPLIER: Record<Brightness, number> = { faint: 1.25, dim: 1, clear: 0.85 };
export const DISTANCE_MULTIPLIER: Record<Distance, number> = { near: 0.9, middle: 1, far: 1.2 };
export const CENTER_MULTIPLIER: Record<CenterLevel, number> = { easy: 0.9, normal: 1, hard: 1.15 };

export function settingsMultiplier(s: EdgeWatchSettings): number {
  return Math.round(BRIGHTNESS_MULTIPLIER[s.brightness] * DISTANCE_MULTIPLIER[s.distance] * CENTER_MULTIPLIER[s.center] * 100) / 100;
}

export interface ScoreInput {
  seen: number;
  speedPoints: number;
  falseAlarms: number;
  /** 0–1: share of the middle task done right. */
  centerShare: number;
}

export function computeScore(s: EdgeWatchSettings, input: ScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Lights noticed', detail: `${input.seen} × ${SEEN_POINTS}`, points: input.seen * SEEN_POINTS }];
  if (input.speedPoints > 0) parts.push({ label: 'Speed bonus', detail: `up to ${SPEED_BONUS} a light`, points: input.speedPoints });
  if (input.falseAlarms > 0) parts.push({ label: 'False alarms', detail: `${input.falseAlarms} × −${FALSE_ALARM_PENALTY}`, points: -input.falseAlarms * FALSE_ALARM_PENALTY });
  const share = Math.max(0, Math.min(1, input.centerShare));
  const m = Math.round(share * settingsMultiplier(s) * 100) / 100;
  return buildScore(parts, m !== 1 ? { label: `middle task ${Math.round(share * 100)}% right × settings ${settingsMultiplier(s)}`, value: m } : undefined);
}

export function score(s: EdgeWatchSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string, d = 0) => {
    const v = Number(outcome.stats[k]);
    return Number.isFinite(v) ? v : d;
  };
  return computeScore(s, { seen: n('seen'), speedPoints: n('speedPoints'), falseAlarms: n('falseAlarms'), centerShare: n('centerShare', 1) });
}

export function scoringRules(s: EdgeWatchSettings): string[] {
  return [
    `${SEEN_POINTS} per edge light noticed, plus up to ${SPEED_BONUS} for speed (full at ${FAST_RT_MS} ms or faster, none at ${LIGHT_WINDOW_MS / 1000} s).`,
    `−${FALSE_ALARM_PENALTY} for each light press with no light to match.`,
    'All of that is multiplied by the share of the middle task you got right (hits on orange, leaving purple alone, no stray presses), so lights only count in full while your eyes stay on the middle.',
    `Brightness faint ×1.25, clear ×0.85. Distance near ×0.9, far ×1.2. Middle task easy ×0.9, hard ×1.15. Yours: ×${settingsMultiplier(s)}.`,
  ];
}
