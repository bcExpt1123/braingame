import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { LEVELS, type Level, type SoundAlikeSettings, type SpeedId } from './settings';

export const POINTS_PER_CORRECT = 10;
export const LEVEL_MULTIPLIER: Record<Level, number> = { easy: 1, medium: 1.5, hard: 2 };
export const SPEED_MULTIPLIER: Record<SpeedId, number> = { slow: 0.9, normal: 1, fast: 1.2 };

export const pointsFor = (level: Level) => POINTS_PER_CORRECT * LEVEL_MULTIPLIER[level];

/** Score = 10 per right answer × the pair's difficulty, × playback speed. */
export function computeScore(settings: SoundAlikeSettings, right: Record<Level, number>): ScoreBreakdown {
  const parts = LEVELS.filter((l) => right[l.id] > 0).map(
    (l): ScorePart => ({ label: `Right answers, ${l.id} pairs`, detail: `${right[l.id]} × ${pointsFor(l.id)}`, points: right[l.id] * pointsFor(l.id) }),
  );
  if (!parts.length) parts.push({ label: 'Right answers', detail: '0', points: 0 });
  const mult = SPEED_MULTIPLIER[settings.speed];
  return buildScore(parts, mult !== 1 ? { label: `${settings.speed} speech`, value: mult } : undefined);
}

export function score(settings: SoundAlikeSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { easy: n('rightEasy'), medium: n('rightMedium'), hard: n('rightHard') });
}

export function scoringRules(s: SoundAlikeSettings): string[] {
  return [
    `${POINTS_PER_CORRECT} points for each right answer × the pair's difficulty: easy ×${LEVEL_MULTIPLIER.easy}, medium ×${LEVEL_MULTIPLIER.medium}, hard ×${LEVEL_MULTIPLIER.hard}. A wrong answer scores nothing.`,
    `Playback speed: slow ×${SPEED_MULTIPLIER.slow}, normal ×${SPEED_MULTIPLIER.normal}, fast ×${SPEED_MULTIPLIER.fast} (this round: ×${SPEED_MULTIPLIER[s.speed]}).`,
    'Answer times are logged but not scored. How clear the syllables are depends on your browser’s voice, so compare only with your own past rounds.',
  ];
}
