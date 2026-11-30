import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { GameOutcome } from '../../core/games/types';
import { CONTENT_LABELS, pairCount, type ConcentrationSettings, type ContentType } from './settings';

/** Harder-to-remember content is worth more. */
export const CONTENT_MULTIPLIER: Record<ContentType, number> = {
  number: 1,
  letter: 1,
  symbol: 1.1,
  'letter-number': 1.25,
};

export const POINTS_PER_PAIR = 100;
/** Par time per pair in time mode. */
export const PAR_SECONDS_PER_PAIR = 5;
/** Par clicks per pair in count mode (2 is perfect: every flip is new or a known match). */
export const PAR_CLICKS_PER_PAIR = 4;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export interface ConcentrationScoreInput {
  pairs: number;
  /** Pairs actually found. */
  matches: number;
  clicks: number;
  durationMs: number;
  won: boolean;
}

/**
 * Score = (base + performance bonus) × content multiplier.
 * - base: 100 per pair found.
 * - time mode: bonus = base × (par − time) / par, between −50% and +100% of base.
 * - count mode: bonus = base × (par − clicks) / (par − minimum), between −50% and +100% of base.
 * The performance bonus is only given for a solved board.
 */
export function computeScore(settings: ConcentrationSettings, input: ConcentrationScoreInput): ScoreBreakdown {
  const base = input.matches * POINTS_PER_PAIR;
  const parts: ScorePart[] = [
    { label: 'Pairs found', detail: `${input.matches} × ${POINTS_PER_PAIR}`, points: base },
  ];

  if (input.won) {
    if (settings.mode === 'time') {
      const par = input.pairs * PAR_SECONDS_PER_PAIR;
      const sec = input.durationMs / 1000;
      const ratio = clamp((par - sec) / par, -0.5, 1);
      parts.push({
        label: ratio >= 0 ? 'Speed bonus' : 'Slow penalty',
        detail: `${sec.toFixed(1)} s vs par ${par} s`,
        points: Math.round(base * ratio),
      });
    } else {
      const min = input.pairs * 2;
      const par = input.pairs * PAR_CLICKS_PER_PAIR;
      const ratio = clamp((par - input.clicks) / (par - min), -0.5, 1);
      parts.push({
        label: ratio >= 0 ? 'Efficiency bonus' : 'Extra clicks penalty',
        detail: `${input.clicks} clicks vs par ${par} (best possible ${min})`,
        points: Math.round(base * ratio),
      });
    }
  }

  const mult = CONTENT_MULTIPLIER[settings.contentType];
  return buildScore(parts, mult !== 1 ? { label: `${CONTENT_LABELS[settings.contentType]} content`, value: mult } : undefined);
}

export function score(settings: ConcentrationSettings, outcome: GameOutcome): ScoreBreakdown {
  return computeScore(settings, {
    pairs: pairCount(settings.size),
    matches: Number(outcome.stats.matches ?? 0),
    clicks: Number(outcome.stats.clicks ?? 0),
    durationMs: outcome.durationMs,
    won: outcome.result === 'won',
  });
}

export function scoringRules(s: ConcentrationSettings): string[] {
  const pairs = pairCount(s.size);
  const rules = [`${POINTS_PER_PAIR} points per pair found (${pairs * POINTS_PER_PAIR} for this board).`];
  if (s.mode === 'time') {
    rules.push(
      `Par time is ${PAR_SECONDS_PER_PAIR} s per pair (${pairs * PAR_SECONDS_PER_PAIR} s here). Beat it for up to +100%; going slower costs up to −50%.`,
    );
  } else {
    rules.push(
      `Par is ${PAR_CLICKS_PER_PAIR} clicks per pair (${pairs * PAR_CLICKS_PER_PAIR} here; best possible ${pairs * 2}). Fewer clicks give up to +100%; more cost up to −50%.`,
    );
  }
  const mult = CONTENT_MULTIPLIER[s.contentType];
  if (mult !== 1) rules.push(`${CONTENT_LABELS[s.contentType]} content multiplies the score by ×${mult}.`);
  return rules;
}
