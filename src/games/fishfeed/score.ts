import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { FishFeedSettings, SpeedId } from './settings';

/** Each fish fed earns this × the number of fish in its round, so a round of n fish earns 5 × n². */
export const POINTS_PER_FISH_PER_FISH = 5;
/** Feeding a fish that has already eaten. */
export const DOUBLE_FEED_PENALTY = 20;
export const SPEED_MULTIPLIER: Record<SpeedId, number> = { slow: 0.85, normal: 1, fast: 1.2 };

export interface FishFeedScoreInput {
  fishFed: number;
  /** Σ fish² over cleared rounds. */
  fishSquares: number;
  doubleFeeds: number;
}

export function computeScore(settings: FishFeedSettings, input: FishFeedScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [
    { label: 'Fish fed', detail: `${input.fishFed} fish × ${POINTS_PER_FISH_PER_FISH} × fish in the round`, points: input.fishSquares * POINTS_PER_FISH_PER_FISH },
  ];
  if (input.doubleFeeds > 0) {
    parts.push({ label: 'Double feeds', detail: `${input.doubleFeeds} × −${DOUBLE_FEED_PENALTY}`, points: -input.doubleFeeds * DOUBLE_FEED_PENALTY });
  }
  const mult = SPEED_MULTIPLIER[settings.speed] ?? 1;
  return buildScore(parts, mult !== 1 ? { label: 'Speed', value: mult } : undefined);
}

export function score(settings: FishFeedSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { fishFed: n('fishFed'), fishSquares: n('fishSquares'), doubleFeeds: n('doubleFeeds') });
}

export function scoringRules(s: FishFeedSettings): string[] {
  return [
    `Each fish you feed earns ${POINTS_PER_FISH_PER_FISH} × the number of fish in the pond, so busier ponds are worth more: 4 fish earn ${4 * 4 * POINTS_PER_FISH_PER_FISH}, 8 fish earn ${8 * 8 * POINTS_PER_FISH_PER_FISH}.`,
    `Feeding a fish that has already eaten costs ${DOUBLE_FEED_PENALTY} points (the score never goes below 0).`,
    s.adaptive
      ? 'Adaptive: a round with no double feeds adds a fish, a round with 2 or more takes one away. Past 12 fish the fish swim faster instead.'
      : 'Every round adds a fish. Past 12 fish the fish swim faster instead.',
    `Speed multiplier: slow ×${SPEED_MULTIPLIER.slow}, fast ×${SPEED_MULTIPLIER.fast} (this game: ×${SPEED_MULTIPLIER[s.speed]}).`,
  ];
}
