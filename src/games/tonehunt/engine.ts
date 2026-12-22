import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { gapSemitones, type ToneHuntSettings } from './settings';

/** Timing of a trial, ms. Each sequence tone owns one slot: a tap during a target's slot is a hit. */
export const TARGET_MS = 700;
export const LEAD_MS = 900;
export const TONE_MS = 300;
export const SLOT_MS = 750;
export const TAIL_MS = 500;

/** Pitch gap limits and steps, in semitones. */
export const MIN_GAP = 0.25;
export const MAX_GAP = 6;
export const NARROWER = 0.75;
export const WIDER = 1.3;
export const HIT_POINTS = 20;
export const FALSE_TAP_PENALTY = 15;

export interface Trial {
  /** Target pitch, Hz. */
  target: number;
  /** Pitch of each tone in the sequence, Hz. */
  tones: number[];
  isTarget: boolean[];
  gap: number;
}

export interface TrialResult {
  gap: number;
  targets: number;
  hits: number;
  misses: number;
  falseTaps: number;
  /** Per slot: tapped or not. */
  taps: boolean[];
}

export interface ToneHuntState {
  settings: ToneHuntSettings;
  gap: number;
  trial: Trial;
  results: TrialResult[];
}

export const semis = (hz: number, st: number) => hz * 2 ** (st / 12);

/** Target slots: about a quarter of the sequence, never the first slot, never two in a row. */
export function targetSlots(length: number, rng: Rng): boolean[] {
  const count = Math.max(2, Math.round(length / 4));
  for (;;) {
    const rest = shuffle(
      Array.from({ length: length - 1 }, (_, i) => i < count),
      rng,
    );
    const flags = [false, ...rest];
    if (!flags.some((f, i) => f && flags[i - 1])) return flags;
  }
}

/**
 * Non-target tones sit one gap above or below the target (sometimes two gaps), so telling them
 * apart is exactly as hard as the gap. The target pitch moves around between trials.
 */
export function makeTrial(length: number, gap: number, rng: Rng = Math.random): Trial {
  const target = semis(330, randomInt(13, rng));
  const isTarget = targetSlots(length, rng);
  const tones = isTarget.map((t) => {
    if (t) return target;
    const sign = rng() < 0.5 ? -1 : 1;
    const steps = rng() < 0.3 ? 2 : 1;
    return semis(target, sign * steps * gap);
  });
  return { target, tones, isTarget, gap };
}

export function createGame(settings: ToneHuntSettings, rng: Rng = Math.random): ToneHuntState {
  const gap = gapSemitones(settings.gap);
  return { settings, gap, trial: makeTrial(settings.length, gap, rng), results: [] };
}

/** Next gap: narrower after a perfect trial, wider after two or more mistakes. */
export function nextGap(gap: number, mistakes: number): number {
  const g = mistakes === 0 ? gap * NARROWER : mistakes >= 2 ? gap * WIDER : gap;
  return Math.round(Math.min(MAX_GAP, Math.max(MIN_GAP, g)) * 100) / 100;
}

export function scoreTrial(trial: Trial, taps: boolean[]): TrialResult {
  let hits = 0;
  let misses = 0;
  let falseTaps = 0;
  trial.isTarget.forEach((t, i) => {
    if (t && taps[i]) hits++;
    else if (t) misses++;
    else if (taps[i]) falseTaps++;
  });
  return { gap: trial.gap, targets: hits + misses, hits, misses, falseTaps, taps: trial.isTarget.map((_, i) => !!taps[i]) };
}

/** A new sequence for the current trial at the same gap (after a pause: the same one would be heard twice). */
export function redeal(s: ToneHuntState, rng: Rng = Math.random): ToneHuntState {
  if (s.results.length >= s.settings.trials) return s;
  return { ...s, trial: makeTrial(s.settings.length, s.trial.gap, rng) };
}

/** Ends the current trial with the taps given and deals the next one. */
export function finishTrial(s: ToneHuntState, taps: boolean[], rng: Rng = Math.random) {
  const result = scoreTrial(s.trial, taps);
  const results = [...s.results, result];
  const gap = nextGap(s.gap, result.misses + result.falseTaps);
  const done = results.length >= s.settings.trials;
  const next: ToneHuntState = { ...s, results, gap, trial: done ? s.trial : makeTrial(s.settings.length, gap, rng) };
  return { state: next, result, done };
}

export const isDone = (s: ToneHuntState) => s.results.length >= s.settings.trials;
export const sequenceStartMs = TARGET_MS + LEAD_MS;
export const trialLengthMs = (t: Trial) => sequenceStartMs + t.tones.length * SLOT_MS + TAIL_MS;

/** Slot index at `ms` into the trial, or -1 outside the sequence. */
export function slotAt(t: Trial, ms: number): number {
  const i = Math.floor((ms - sequenceStartMs) / SLOT_MS);
  return ms >= sequenceStartMs && i < t.tones.length ? i : -1;
}

export interface ToneHuntSummary {
  hits: number;
  misses: number;
  falseTaps: number;
  targets: number;
  hitRate: number;
  /** Smallest gap of a perfect trial, in cents; 0 if none. */
  bestGapCents: number;
  finalGapCents: number;
}

export function summarize(s: ToneHuntState): ToneHuntSummary {
  const sum = (k: 'hits' | 'misses' | 'falseTaps' | 'targets') => s.results.reduce((a, r) => a + r[k], 0);
  const perfect = s.results.filter((r) => r.misses === 0 && r.falseTaps === 0);
  const targets = sum('targets');
  return {
    hits: sum('hits'),
    misses: sum('misses'),
    falseTaps: sum('falseTaps'),
    targets,
    hitRate: targets ? Math.round((sum('hits') / targets) * 100) : 0,
    bestGapCents: perfect.length ? Math.round(Math.min(...perfect.map((r) => r.gap)) * 100) : 0,
    finalGapCents: Math.round(s.gap * 100),
  };
}
