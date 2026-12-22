import { median } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import { MAX_FLASH_MS, MIN_FLASH_MS, type WideViewSettings } from './settings';

/** Symbols that can flash in the center. */
export const SYMBOLS = ['circle', 'square', 'triangle', 'diamond'] as const;
export type SymbolId = (typeof SYMBOLS)[number];
/** Spots for the target, clockwise from the top. */
export const SPOTS = 8;
export const SPOT_NAMES = ['top', 'top right', 'right', 'bottom right', 'bottom', 'bottom left', 'left', 'top left'];

/** Right answer: the next flash is this much shorter. */
export const FASTER = 0.85;
/** Wrong answer: the next flash is this much longer. */
export const SLOWER = 1.25;

export interface Trial {
  symbol: SymbolId;
  spot: number;
  flashMs: number;
}

export interface Answer extends Trial {
  n: number;
  saidSymbol: SymbolId | null;
  saidSpot: number | null;
  symbolRight: boolean;
  spotRight: boolean;
  correct: boolean;
}

export function createTrial(flashMs: number, prev: Trial | null, rng: Rng = Math.random): Trial {
  let spot = randomInt(SPOTS, rng);
  if (prev && spot === prev.spot) spot = (spot + 1 + randomInt(SPOTS - 1, rng)) % SPOTS;
  return { symbol: SYMBOLS[randomInt(SYMBOLS.length, rng)], spot, flashMs };
}

/** The staircase: shorter after a fully right trial, longer otherwise. Fixed mode never changes. */
export function nextFlash(settings: Pick<WideViewSettings, 'mode'>, flashMs: number, correct: boolean): number {
  if (settings.mode === 'fixed') return flashMs;
  const next = Math.round(flashMs * (correct ? FASTER : SLOWER));
  return Math.min(MAX_FLASH_MS, Math.max(MIN_FLASH_MS, next));
}

export function answerTrial(t: Trial, n: number, saidSymbol: SymbolId | null, saidSpot: number | null): Answer {
  const symbolRight = saidSymbol === t.symbol;
  const spotRight = saidSpot === t.spot;
  return { ...t, n, saidSymbol, saidSpot, symbolRight, spotRight, correct: symbolRight && spotRight };
}

/**
 * Distractor positions: 3 rings × 8 directions; the target uses the outer ring, so the other 23
 * spots get a distractor.
 */
export function distractorSpots(targetSpot: number): { ring: number; spot: number }[] {
  const out: { ring: number; spot: number }[] = [];
  for (let ring = 0; ring < 3; ring++)
    for (let spot = 0; spot < SPOTS; spot++) if (!(ring === 2 && spot === targetSpot)) out.push({ ring, spot });
  return out;
}

export interface WideSummary {
  trials: number;
  correct: number;
  symbolRight: number;
  spotRight: number;
  accuracy: number;
  finalMs: number;
  /** Shortest flash time with a fully right answer (0 if none). */
  bestMs: number;
  /** Median flash time over the last 10 trials: a steadier read of where the staircase settled. */
  thresholdMs: number;
}

export function summarize(answers: readonly Answer[], finalMs: number): WideSummary {
  const right = answers.filter((a) => a.correct);
  return {
    trials: answers.length,
    correct: right.length,
    symbolRight: answers.filter((a) => a.symbolRight).length,
    spotRight: answers.filter((a) => a.spotRight).length,
    accuracy: answers.length ? Math.round((right.length / answers.length) * 100) : 0,
    finalMs,
    bestMs: right.length ? Math.min(...right.map((a) => a.flashMs)) : 0,
    thresholdMs: Math.round(median(answers.slice(-10).map((a) => a.flashMs))),
  };
}
