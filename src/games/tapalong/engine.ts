import { median } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import { MAX_LENGTH } from './settings';

/** A major pentatonic scale over about an octave and a half (G A B D E G A B). */
export const SCALE = [392, 440, 494, 587, 659, 784, 880, 988];

export interface Note {
  /** Index into SCALE. */
  pitch: number;
  /** Time from the first note, ms. */
  t: number;
  /** Length in eighth notes, for drawing. */
  steps: number;
}

export const eighthMs = (bpm: number) => 60000 / bpm / 2;

/** Gaps between notes, in eighths. Longer melodies mix in more kinds of gaps. */
export function gapChoices(length: number): number[] {
  if (length <= 4) return [2, 2, 1, 4];
  if (length <= 7) return [2, 1, 1, 3, 4];
  return [1, 1, 2, 3, 2, 4];
}

/**
 * A melody on an eighth-note grid: pitches walk up and down the scale in small steps, and the rhythm
 * always has at least two different gaps (an even pulse would be no rhythm to remember).
 */
export function createMelody(length: number, bpm: number, rng: Rng = Math.random): Note[] {
  const gaps = gapChoices(length);
  for (;;) {
    const steps = Array.from({ length }, () => gaps[randomInt(gaps.length, rng)]);
    steps[length - 1] = 2;
    if (length > 2 && new Set(steps.slice(0, -1)).size < 2) continue;
    let pitch = 2 + randomInt(3, rng);
    let at = 0;
    return steps.map((s, i) => {
      if (i > 0) {
        const move = [-2, -1, -1, 1, 1, 2][randomInt(6, rng)];
        pitch = Math.min(SCALE.length - 1, Math.max(0, pitch + move));
      }
      const note = { pitch, t: Math.round(at * eighthMs(bpm)), steps: s };
      at += s;
      return note;
    });
  }
}

/** Room for one gap: the tolerance, or 15% of the gap when that is more. */
export const gapTolerance = (gapMs: number, toleranceMs: number) => Math.max(toleranceMs, Math.round(gapMs * 0.15));

/** Points for a note: 10, + up to 10 more the closer its gap is (the first note, which has no gap, gets the 10). */
export function notePoints(errMs: number | null, tolMs: number): number {
  if (errMs == null) return 10;
  return 10 + Math.round(10 * Math.max(0, 1 - Math.abs(errMs) / tolMs));
}

export interface NoteResult {
  t: number;
  /** Tap time from the first tap, ms; null when not tapped. */
  tapT: number | null;
  /** Gap error: (tap gap − note gap) ms; null for the first note or a missing tap. */
  errMs: number | null;
  hit: boolean;
  points: number;
}

export interface Judgement {
  notes: NoteResult[];
  hits: number;
  points: number;
  /** Median |gap error| over hit notes after the first, ms (0 if none). */
  medianErrMs: number;
}

/**
 * Judges the rhythm gap by gap: each note after the first is hit when the time since the previous tap
 * matches the time since the previous note, within the gap's tolerance. So one late tap costs one note,
 * not every note after it. The first note counts as long as it's tapped. Extra taps are ignored.
 */
export function judge(melody: readonly Note[], taps: readonly number[], toleranceMs: number): Judgement {
  const t0 = taps[0] ?? 0;
  const notes = melody.map((n, i): NoteResult => {
    const tap = taps[i];
    if (tap == null) return { t: n.t, tapT: null, errMs: null, hit: false, points: 0 };
    const tapT = Math.round(tap - t0);
    if (i === 0) return { t: n.t, tapT, errMs: null, hit: true, points: notePoints(null, toleranceMs) };
    const gap = n.t - melody[i - 1].t;
    const errMs = Math.round(tap - taps[i - 1] - gap);
    const tol = gapTolerance(gap, toleranceMs);
    const hit = Math.abs(errMs) <= tol;
    return { t: n.t, tapT, errMs, hit, points: hit ? notePoints(errMs, tol) : 0 };
  });
  const hits = notes.filter((n) => n.hit);
  const errs = hits.filter((n) => n.errMs != null).map((n) => Math.abs(n.errMs!));
  return { notes, hits: hits.length, points: hits.reduce((s, n) => s + n.points, 0), medianErrMs: Math.round(median(errs)) };
}

/** Melodies get longer: one more note after a melody tapped back in full. */
export const nextLength = (length: number, hits: number) => (hits === length ? Math.min(MAX_LENGTH, length + 1) : length);

export interface RoundResult {
  round: number;
  length: number;
  hits: number;
  points: number;
  medianErrMs: number;
}

export interface TapSummary {
  rounds: number;
  notes: number;
  hits: number;
  accuracy: number;
  perfect: number;
  longestPerfect: number;
  medianErrMs: number;
}

export function summarize(results: readonly RoundResult[]): TapSummary {
  const notes = results.reduce((s, r) => s + r.length, 0);
  const hits = results.reduce((s, r) => s + r.hits, 0);
  const perfect = results.filter((r) => r.hits === r.length);
  return {
    rounds: results.length,
    notes,
    hits,
    accuracy: notes ? Math.round((hits / notes) * 100) : 0,
    perfect: perfect.length,
    longestPerfect: perfect.reduce((m, r) => Math.max(m, r.length), 0),
    medianErrMs: Math.round(median(results.filter((r) => r.hits > 1).map((r) => r.medianErrMs))),
  };
}
