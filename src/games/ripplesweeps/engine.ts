import { median } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import type { Contrast, RippleSweepsSettings } from './settings';

export type Dir = 'out' | 'in';
export type Pattern = 'out-out' | 'out-in' | 'in-out' | 'in-in';
export const PATTERNS: Pattern[] = ['out-out', 'out-in', 'in-out', 'in-in'];

export const MIN_MS = 30;
export const MAX_MS = 800;
export const FASTER = 0.85;
export const SLOWER = 1.25;
export const ANSWER_LIMIT_MS = 6000;
/** Ring speed in ring-spacings per second: fast enough that even a short flash shows the direction. */
export const RINGS_PER_SEC = 3.2;

/** Ring colors per contrast, as [dark band, light band]. */
export const CONTRAST_COLORS: Record<Contrast, [string, string]> = {
  high: ['#1f3b57', '#e3edf6'],
  medium: ['#4d6b88', '#c3d3e2'],
  low: ['#7d95ab', '#adc0d2'],
};

export interface Trial {
  pattern: Pattern;
  durationMs: number;
}

export interface TrialRecord {
  pattern: Pattern;
  given: Pattern | null;
  correct: boolean;
  durationMs: number;
  points: number;
  rtMs: number;
}

export interface RippleSweepsState {
  settings: RippleSweepsSettings;
  durationMs: number;
  trial: Trial;
  records: TrialRecord[];
}

export const dirs = (p: Pattern) => p.split('-') as [Dir, Dir];
/** Blank gap between the two patterns: the same as their length, at least 60 ms. */
export const gapMs = (d: number) => Math.max(60, d);

export function nextDuration(ms: number, correct: boolean): number {
  return Math.min(MAX_MS, Math.max(MIN_MS, Math.round(ms * (correct ? FASTER : SLOWER))));
}

/** Points for a right answer: more at shorter durations (26 at 250 ms, 50 at 100 ms, 143 at 30 ms). */
export function answerPoints(ms: number): number {
  return Math.round(10 + 4000 / Math.max(MIN_MS, ms));
}

export function makeTrial(durationMs: number, rng: Rng = Math.random): Trial {
  return { pattern: PATTERNS[randomInt(PATTERNS.length, rng)], durationMs };
}

export function createGame(settings: RippleSweepsSettings, rng: Rng = Math.random): RippleSweepsState {
  return { settings, durationMs: settings.startMs, trial: makeTrial(settings.startMs, rng), records: [] };
}

export const isDone = (s: RippleSweepsState) => s.records.length >= s.settings.trials;

/** A new pattern for the current trial at the same duration (after a pause: the same one would be seen twice). */
export function redeal(s: RippleSweepsState, rng: Rng = Math.random): RippleSweepsState {
  if (isDone(s)) return s;
  return { ...s, trial: makeTrial(s.trial.durationMs, rng) };
}

export function answer(s: RippleSweepsState, given: Pattern | null, rtMs: number, rng: Rng = Math.random) {
  const correct = given === s.trial.pattern;
  const record: TrialRecord = { pattern: s.trial.pattern, given, correct, durationMs: s.trial.durationMs, points: correct ? answerPoints(s.trial.durationMs) : 0, rtMs: Math.round(rtMs) };
  const records = [...s.records, record];
  const durationMs = nextDuration(s.durationMs, correct);
  const done = records.length >= s.settings.trials;
  return { state: { ...s, records, durationMs, trial: done ? s.trial : makeTrial(durationMs, rng) }, record, done };
}

/**
 * Ring band edges for a disc of radius R: band k covers [o + k·S/2, o + (k+1)·S/2) where o is the ring
 * offset, which grows (outward) or shrinks (inward) with time. Returns radii from the outside in with the
 * band color index (0 dark, 1 light) just inside each radius.
 */
export function ringBands(R: number, spacing: number, offset: number): { r: number; color: 0 | 1 }[] {
  const half = spacing / 2;
  const o = ((offset % spacing) + spacing) % spacing;
  const parity = (r: number) => (((Math.floor((r - o) / half) % 2) + 2) % 2) as 0 | 1;
  const out: { r: number; color: 0 | 1 }[] = [{ r: R, color: parity(R - 1e-6) }];
  let k = Math.floor((R - o) / half);
  for (let b = o + k * half; b > 0; b = o + --k * half) if (b < R) out.push({ r: b, color: parity(b - 1e-6) });
  return out;
}

/** Ring offset after `ms` of movement in direction `dir`. */
export const ringOffset = (dir: Dir, ms: number, spacing: number) => (dir === 'out' ? 1 : -1) * (ms / 1000) * RINGS_PER_SEC * spacing;

export interface RippleSweepsSummary {
  correct: number;
  wrong: number;
  timeouts: number;
  accuracy: number;
  points: number;
  bestMs: number;
  finalMs: number;
  medianRtMs: number;
}

export function summarize(s: RippleSweepsState): RippleSweepsSummary {
  const right = s.records.filter((r) => r.correct);
  const timeouts = s.records.filter((r) => r.given == null).length;
  return {
    correct: right.length,
    wrong: s.records.length - right.length - timeouts,
    timeouts,
    accuracy: s.records.length ? Math.round((right.length / s.records.length) * 100) : 0,
    points: right.reduce((a, r) => a + r.points, 0),
    bestMs: right.length ? Math.min(...right.map((r) => r.durationMs)) : 0,
    finalMs: s.durationMs,
    medianRtMs: Math.round(median(right.map((r) => r.rtMs))),
  };
}
