import { median } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import { MAX_LENGTH, MIN_LENGTH } from './settings';

export interface Note {
  pad: number;
  /** Time from the first note, ms. */
  t: number;
}

export interface Tap {
  pad: number;
  /** Time of the tap on any clock, ms; only differences matter. */
  t: number;
}

/** Steps between notes, in eighth notes. Longer patterns use more kinds of gaps. */
export function gapChoices(length: number): number[] {
  if (length <= 4) return [2, 2, 1];
  if (length <= 6) return [2, 1, 1, 3];
  return [1, 1, 2, 3, 1];
}

export function eighthMs(bpm: number): number {
  return 60000 / bpm / 2;
}

/**
 * A rhythm on an eighth-note grid. The same pad never comes more than twice in a row, and with
 * 4+ notes every pad is used at least once (when there are enough notes).
 */
export function createPattern(length: number, pads: number, bpm: number, rng: Rng = Math.random): Note[] {
  for (;;) {
    const notes: Note[] = [];
    let step = 0;
    const gaps = gapChoices(length);
    for (let i = 0; i < length; i++) {
      let pad = randomInt(pads, rng);
      if (i >= 2 && notes[i - 1].pad === pad && notes[i - 2].pad === pad) pad = (pad + 1 + randomInt(pads - 1, rng)) % pads;
      notes.push({ pad, t: Math.round(step * eighthMs(bpm)) });
      step += gaps[randomInt(gaps.length, rng)];
    }
    const used = new Set(notes.map((n) => n.pad)).size;
    if (length < 4 || used === Math.min(pads, length)) return notes;
  }
}

export interface NoteResult {
  pad: number;
  /** Where the note was due, ms from the first note. */
  t: number;
  /** The matching tap, ms from the first tap; null if there was none. */
  tapT: number | null;
  tapPad: number | null;
  /** Tap time − due time, ms (null without a tap). */
  errMs: number | null;
  hit: boolean;
  points: number;
}

export interface Judgement {
  notes: NoteResult[];
  hits: number;
  points: number;
  /** Median of |error| over hits, ms (0 if none). */
  medianErrMs: number;
}

/** A hit: 10 points, + up to 10 more the closer it is (full at 0 ms, none at the tolerance). */
export function hitPoints(errMs: number, toleranceMs: number): number {
  return 10 + Math.round(10 * Math.max(0, 1 - Math.abs(errMs) / toleranceMs));
}

/**
 * Compares taps with the pattern, note by note in order. Time is counted from each one's first
 * note, so starting late doesn't matter; only the rhythm does. A note is hit when the tap is on the
 * right pad within the tolerance. Extra taps are ignored.
 */
export function judge(pattern: readonly Note[], taps: readonly Tap[], toleranceMs: number): Judgement {
  const t0 = taps[0]?.t ?? 0;
  const notes = pattern.map((n, i): NoteResult => {
    const tap = taps[i];
    if (!tap) return { pad: n.pad, t: n.t, tapT: null, tapPad: null, errMs: null, hit: false, points: 0 };
    const tapT = Math.round(tap.t - t0);
    const errMs = tapT - n.t;
    const hit = tap.pad === n.pad && Math.abs(errMs) <= toleranceMs;
    return { pad: n.pad, t: n.t, tapT, tapPad: tap.pad, errMs, hit, points: hit ? hitPoints(errMs, toleranceMs) : 0 };
  });
  const hitNotes = notes.filter((n) => n.hit);
  return {
    notes,
    hits: hitNotes.length,
    points: hitNotes.reduce((s, n) => s + n.points, 0),
    // The first note is always 0 ms off (time starts there), so it's left out when there are others.
    medianErrMs: Math.round(median(hitNotes.slice(hitNotes[0] === notes[0] && hitNotes.length > 1 ? 1 : 0).map((n) => Math.abs(n.errMs ?? 0)))),
  };
}

/** Next pattern length: +1 after a perfect playback, −1 when fewer than half the notes were hit. */
export function nextLength(length: number, hits: number): number {
  if (hits === length) return Math.min(MAX_LENGTH, length + 1);
  if (hits * 2 < length) return Math.max(MIN_LENGTH, length - 1);
  return length;
}

export interface RoundResult {
  round: number;
  length: number;
  hits: number;
  points: number;
  medianErrMs: number;
}

export interface BeatSummary {
  rounds: number;
  notes: number;
  hits: number;
  accuracy: number;
  perfect: number;
  longestPerfect: number;
  medianErrMs: number;
}

export function summarize(results: readonly RoundResult[]): BeatSummary {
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
