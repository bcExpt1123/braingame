import { median } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import type { PitchSweepsSettings } from './settings';

export type Dir = 'up' | 'down';
export type Pattern = 'up-up' | 'up-down' | 'down-up' | 'down-down';
export const PATTERNS: Pattern[] = ['up-up', 'up-down', 'down-up', 'down-down'];

/** Sweep length limits and staircase steps. */
export const MIN_MS = 20;
export const MAX_MS = 500;
export const FASTER = 0.85;
export const SLOWER = 1.25;
/** Time to answer after the second sweep. */
export const ANSWER_LIMIT_MS = 6000;

export interface Trial {
  pattern: Pattern;
  sweepMs: number;
}

export interface TrialRecord {
  pattern: Pattern;
  given: Pattern | null;
  correct: boolean;
  sweepMs: number;
  points: number;
  rtMs: number;
}

export interface PitchSweepsState {
  settings: PitchSweepsSettings;
  sweepMs: number;
  trial: Trial;
  records: TrialRecord[];
}

export const dirs = (p: Pattern) => p.split('-') as [Dir, Dir];
/** The gap between the two sweeps equals the sweep length (at least 40 ms), so both shrink together. */
export const gapMs = (sweepMs: number) => Math.max(40, sweepMs);
export const playMs = (sweepMs: number) => sweepMs * 2 + gapMs(sweepMs);

export function nextSweep(ms: number, correct: boolean): number {
  return Math.min(MAX_MS, Math.max(MIN_MS, Math.round(ms * (correct ? FASTER : SLOWER))));
}

/** Points for a right answer: more at shorter sweeps (30 at 150 ms, 50 at 75 ms, 160 at 20 ms). */
export function answerPoints(sweepMs: number): number {
  return Math.round(10 + 3000 / Math.max(MIN_MS, sweepMs));
}

export function makeTrial(sweepMs: number, rng: Rng = Math.random): Trial {
  return { pattern: PATTERNS[randomInt(PATTERNS.length, rng)], sweepMs };
}

export function createGame(settings: PitchSweepsSettings, rng: Rng = Math.random): PitchSweepsState {
  return { settings, sweepMs: settings.startMs, trial: makeTrial(settings.startMs, rng), records: [] };
}

export const isDone = (s: PitchSweepsState) => s.records.length >= s.settings.trials;

/** A new pattern for the current trial at the same length (after a pause: the same one would be heard twice). */
export function redeal(s: PitchSweepsState, rng: Rng = Math.random): PitchSweepsState {
  if (isDone(s)) return s;
  return { ...s, trial: makeTrial(s.trial.sweepMs, rng) };
}

export function answer(s: PitchSweepsState, given: Pattern | null, rtMs: number, rng: Rng = Math.random) {
  const correct = given === s.trial.pattern;
  const record: TrialRecord = { pattern: s.trial.pattern, given, correct, sweepMs: s.trial.sweepMs, points: correct ? answerPoints(s.trial.sweepMs) : 0, rtMs: Math.round(rtMs) };
  const records = [...s.records, record];
  const sweepMs = nextSweep(s.sweepMs, correct);
  const done = records.length >= s.settings.trials;
  return { state: { ...s, records, sweepMs, trial: done ? s.trial : makeTrial(sweepMs, rng) }, record, done };
}

export interface PitchSweepsSummary {
  correct: number;
  wrong: number;
  timeouts: number;
  accuracy: number;
  points: number;
  /** Shortest sweep answered right, ms (0 if none). */
  bestMs: number;
  /** Sweep length the staircase ended on, ms. */
  finalMs: number;
  medianRtMs: number;
}

export function summarize(s: PitchSweepsState): PitchSweepsSummary {
  const right = s.records.filter((r) => r.correct);
  const timeouts = s.records.filter((r) => r.given == null).length;
  return {
    correct: right.length,
    wrong: s.records.length - right.length - timeouts,
    timeouts,
    accuracy: s.records.length ? Math.round((right.length / s.records.length) * 100) : 0,
    points: right.reduce((a, r) => a + r.points, 0),
    bestMs: right.length ? Math.min(...right.map((r) => r.sweepMs)) : 0,
    finalMs: s.sweepMs,
    medianRtMs: Math.round(median(right.map((r) => r.rtMs))),
  };
}
