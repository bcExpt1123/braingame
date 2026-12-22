import { median } from '../../core/trials/stats';
import { pickUnique, randomInt, type Rng } from '../../core/utils/random';
import type { BirdWatchSettings } from './settings';

/** The field is a 6 × 4 grid of cells; each bird sits in its own cell, nudged off-center. */
export const COLS = 6;
export const ROWS = 4;
export const CELL = 100;

export const COLORS = [
  { id: 'teal', hex: '#14b8a6' },
  { id: 'coral', hex: '#f97362' },
  { id: 'gold', hex: '#eab308' },
  { id: 'violet', hex: '#8b5cf6' },
] as const;
export type BirdColor = (typeof COLORS)[number]['id'];
export type Feature = 'color' | 'facing' | 'wings';
export const FEATURES: Feature[] = ['color', 'facing', 'wings'];

export interface BirdLook {
  color: BirdColor;
  /** Facing right when true. */
  right: boolean;
  /** Wings up when true, down when false. */
  wingsUp: boolean;
}

export interface Bird {
  cell: number;
  /** Center in field units (600 × 400). */
  x: number;
  y: number;
  odd: boolean;
  look: BirdLook;
}

export interface Trial {
  birds: Bird[];
  /** What makes the odd bird different. */
  feature: Feature;
  flashMs: number;
}

/** Flash time limits, ms, and the staircase steps. */
export const MIN_FLASH_MS = 50;
export const MAX_FLASH_MS = 1200;
export const FASTER = 0.85;
export const SLOWER = 1.25;
/** Time to tap a spot once the flock is gone. */
export const PICK_LIMIT_MS = 5000;

export interface TrialRecord {
  flashMs: number;
  feature: Feature;
  correct: boolean;
  /** Cell tapped, or null when time ran out. */
  given: number | null;
  rtMs: number;
  points: number;
}

export interface BirdWatchState {
  settings: BirdWatchSettings;
  trial: Trial;
  flashMs: number;
  records: TrialRecord[];
}

export const colorHex = (c: BirdColor) => COLORS.find((x) => x.id === c)?.hex ?? '#888';

export function nextFlash(flashMs: number, correct: boolean): number {
  const v = Math.round(flashMs * (correct ? FASTER : SLOWER));
  return Math.min(MAX_FLASH_MS, Math.max(MIN_FLASH_MS, v));
}

/** Points for a right spot: more at shorter flashes (20 at 400 ms, 30 at 200 ms, 90 at 50 ms). */
export function spotPoints(flashMs: number): number {
  return Math.round(10 + 4000 / Math.max(MIN_FLASH_MS, flashMs));
}

function oddLook(base: BirdLook, feature: Feature, rng: Rng): BirdLook {
  if (feature === 'facing') return { ...base, right: !base.right };
  if (feature === 'wings') return { ...base, wingsUp: !base.wingsUp };
  const others = COLORS.filter((c) => c.id !== base.color);
  return { ...base, color: others[randomInt(others.length, rng)].id };
}

export function makeTrial(birds: number, flashMs: number, rng: Rng = Math.random): Trial {
  const cells = pickUnique(
    Array.from({ length: COLS * ROWS }, (_, i) => i),
    birds,
    rng,
  );
  const base: BirdLook = { color: COLORS[randomInt(COLORS.length, rng)].id, right: rng() < 0.5, wingsUp: rng() < 0.5 };
  const feature = FEATURES[randomInt(FEATURES.length, rng)];
  const odd = oddLook(base, feature, rng);
  const oddIndex = randomInt(birds, rng);
  const jitter = () => (rng() - 0.5) * CELL * 0.36;
  return {
    feature,
    flashMs,
    birds: cells.map((cell, i) => ({
      cell,
      x: (cell % COLS) * CELL + CELL / 2 + jitter(),
      y: Math.floor(cell / COLS) * CELL + CELL / 2 + jitter(),
      odd: i === oddIndex,
      look: i === oddIndex ? odd : base,
    })),
  };
}

export function createGame(settings: BirdWatchSettings, rng: Rng = Math.random): BirdWatchState {
  return { settings, flashMs: settings.startMs, trial: makeTrial(settings.birds, settings.startMs, rng), records: [] };
}

export const oddBird = (t: Trial) => t.birds.find((b) => b.odd)!;
export const isDone = (s: BirdWatchState) => s.records.length >= s.settings.trials;

/** A new flock for the current trial at the same flash time (after a pause: the same flock would get a second look). */
export function redeal(s: BirdWatchState, rng: Rng = Math.random): BirdWatchState {
  if (isDone(s)) return s;
  return { ...s, trial: makeTrial(s.settings.birds, s.trial.flashMs, rng) };
}

/** Answers the current trial with a tapped cell (or null on timeout) and deals the next one. */
export function answer(s: BirdWatchState, cell: number | null, rtMs: number, rng: Rng = Math.random) {
  const correct = cell != null && cell === oddBird(s.trial).cell;
  const record: TrialRecord = { flashMs: s.trial.flashMs, feature: s.trial.feature, correct, given: cell, rtMs: Math.round(rtMs), points: correct ? spotPoints(s.trial.flashMs) : 0 };
  const records = [...s.records, record];
  const flashMs = nextFlash(s.flashMs, correct);
  const done = records.length >= s.settings.trials;
  const next: BirdWatchState = { ...s, records, flashMs, trial: done ? s.trial : makeTrial(s.settings.birds, flashMs, rng) };
  return { state: next, record, done };
}

export interface BirdWatchSummary {
  correct: number;
  wrong: number;
  timeouts: number;
  accuracy: number;
  points: number;
  /** Shortest flash at which the odd bird was found, ms, or 0. */
  bestFlashMs: number;
  /** Flash time the staircase ended on, ms. */
  finalFlashMs: number;
  medianRtMs: number;
}

export function summarize(s: BirdWatchState): BirdWatchSummary {
  const right = s.records.filter((r) => r.correct);
  const timeouts = s.records.filter((r) => r.given == null).length;
  return {
    correct: right.length,
    wrong: s.records.length - right.length - timeouts,
    timeouts,
    accuracy: s.records.length ? Math.round((right.length / s.records.length) * 100) : 0,
    points: right.reduce((a, r) => a + r.points, 0),
    bestFlashMs: right.length ? Math.min(...right.map((r) => r.flashMs)) : 0,
    finalFlashMs: s.flashMs,
    medianRtMs: Math.round(median(right.map((r) => r.rtMs))),
  };
}

export const FEATURE_TEXT: Record<Feature, string> = { color: 'a different color', facing: 'facing the other way', wings: 'wings the other way' };
