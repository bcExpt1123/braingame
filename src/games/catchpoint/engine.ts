import { mean, median } from '../../core/trials/stats';
import type { Rng } from '../../core/utils/random';
import { TRACK_W, type CatchPointSettings } from './settings';

/*
 * A ball rolls right toward a finish line and goes behind a cover before it gets there. Press when
 * you think it crosses the line. The ball keeps the speed it had when it went behind the cover, so
 * the crossing can be worked out from what you saw. Start, speed, line and cover change every trial.
 */

export const LEVELS = 4;
/** Ball radius, track units. */
export const BALL_R = 9;
/** Ball's left edge never starts left of this. */
export const START_MIN_X = 20;
/** Least visible run before the cover, track units. */
export const MIN_VISIBLE = 90;
/** The finish line is somewhere in this range. */
export const LINE_RANGE: [number, number] = [310, 370];
/** Hidden stretch (cover's left edge → line) by cover setting, track units. */
export const HIDDEN_RANGE: Record<CatchPointSettings['cover'], [number, number]> = {
  short: [50, 90],
  long: [120, 180],
};
/** Slowest starting speed, units/s. The fastest rises with the level. */
export const SPEED_MIN = 90;
export function speedMaxFor(level: number): number {
  return 140 + 25 * (level - 1);
}
/** How much the speed changes while visible at each level (share of the start speed), when speed changes are on. */
export const SPEED_CHANGE_BY_LEVEL = [0, 0.08, 0.14, 0.2];

/** Presses further off than this score nothing. */
export const CUTOFF_MS = 300;
/** Most points for a trial: a press right on the crossing. */
export const MAX_TRIAL_POINTS = 100;
/** Within this, a press is called perfect. */
export const PERFECT_MS = 20;
/** No press this long after the crossing is a miss. */
export const LATE_LIMIT_MS = 1000;

export interface Trial {
  level: number;
  /** Ball center at the start. */
  startX: number;
  /** Left edge of the cover (the cover runs to the right edge of the track). */
  coverX: number;
  /** The finish line. */
  lineX: number;
  /** Speed at the start and when the ball reaches the cover, units/s (equal when the speed doesn't change). */
  v0: number;
  v1: number;
}

/** Ball center reaches the cover / the line, ms after it starts rolling. */
export function visibleMs(t: Trial): number {
  return ((2 * (t.coverX - t.startX)) / (t.v0 + t.v1)) * 1000;
}
export function crossMs(t: Trial): number {
  return visibleMs(t) + ((t.lineX - t.coverX) / t.v1) * 1000;
}

/** Ball center x, ms after it starts rolling: even acceleration while visible, steady once covered. */
export function positionAt(t: Trial, ms: number): number {
  const T1 = visibleMs(t) / 1000;
  const s = Math.max(0, ms) / 1000;
  if (s <= T1) {
    const a = (t.v1 - t.v0) / T1;
    return t.startX + t.v0 * s + 0.5 * a * s * s;
  }
  return t.coverX + t.v1 * (s - T1);
}

export function levelFor(index: number, trials: number): number {
  return Math.min(LEVELS, 1 + Math.floor((index * LEVELS) / Math.max(1, trials)));
}

const between = (rng: Rng, [lo, hi]: [number, number]) => lo + rng() * (hi - lo);
const r1 = (v: number) => Math.round(v * 10) / 10;

export function makeTrial(settings: CatchPointSettings, level: number, rng: Rng = Math.random): Trial {
  const lineX = between(rng, LINE_RANGE);
  const coverX = lineX - between(rng, HIDDEN_RANGE[settings.cover]);
  const startX = START_MIN_X + rng() * Math.max(0, coverX - MIN_VISIBLE - START_MIN_X);
  const v0 = between(rng, [SPEED_MIN, speedMaxFor(level)]);
  const change = settings.speedChanges ? (SPEED_CHANGE_BY_LEVEL[level - 1] ?? 0) : 0;
  const v1 = change ? v0 * (1 + (rng() < 0.5 ? -change : change)) : v0;
  return { level, startX: r1(startX), coverX: r1(coverX), lineX: r1(lineX), v0: r1(v0), v1: r1(v1) };
}

export function buildTrials(settings: CatchPointSettings, rng: Rng = Math.random): Trial[] {
  return Array.from({ length: settings.trials }, (_, i) => makeTrial(settings, levelFor(i, settings.trials), rng));
}

export type ResultKind = 'hit' | 'off' | 'miss';

export interface TrialRecord {
  /** Press time − crossing time, ms: negative is early. null for a miss. */
  errorMs: number | null;
  kind: ResultKind;
  points: number;
  level: number;
  /** Speed change while visible, percent (0 when steady). */
  speedChangePct: number;
}

export interface CatchPointState {
  trials: Trial[];
  records: TrialRecord[];
}

export function createGame(settings: CatchPointSettings, rng: Rng = Math.random): CatchPointState {
  return { trials: buildTrials(settings, rng), records: [] };
}

export function currentTrial(state: CatchPointState): Trial | undefined {
  return state.trials[state.records.length];
}

export function isDone(state: CatchPointState): boolean {
  return state.records.length >= state.trials.length;
}

/** Points for a press `errorMs` off: 100 dead on, falling evenly to 0 at the cut-off. */
export function pointsFor(errorMs: number): number {
  const e = Math.abs(errorMs);
  return e >= CUTOFF_MS ? 0 : Math.round(MAX_TRIAL_POINTS * (1 - e / CUTOFF_MS));
}

const changePct = (t: Trial) => Math.round(((t.v1 - t.v0) / t.v0) * 100);

/** A press `errorMs` from the crossing (negative = early). */
export function press(state: CatchPointState, errorMs: number): { state: CatchPointState; record: TrialRecord; done: boolean } {
  const trial = currentTrial(state);
  if (!trial) throw new Error('No trial in progress');
  const e = Math.round(errorMs);
  const points = pointsFor(e);
  const record: TrialRecord = { errorMs: e, kind: Math.abs(e) < CUTOFF_MS ? 'hit' : 'off', points, level: trial.level, speedChangePct: changePct(trial) };
  const next = { ...state, records: [...state.records, record] };
  return { state: next, record, done: isDone(next) };
}

/** No press by LATE_LIMIT_MS after the crossing. */
export function miss(state: CatchPointState): { state: CatchPointState; record: TrialRecord; done: boolean } {
  const trial = currentTrial(state);
  if (!trial) throw new Error('No trial in progress');
  const record: TrialRecord = { errorMs: null, kind: 'miss', points: 0, level: trial.level, speedChangePct: changePct(trial) };
  const next = { ...state, records: [...state.records, record] };
  return { state: next, record, done: isDone(next) };
}

/** A fresh trial in place of the current one (after a pause), so a replay can't be timed from memory. */
export function rerollTrial(state: CatchPointState, settings: CatchPointSettings, rng: Rng = Math.random): CatchPointState {
  const i = state.records.length;
  if (i >= state.trials.length) return state;
  const trials = state.trials.slice();
  trials[i] = makeTrial(settings, trials[i].level, rng);
  return { ...state, trials };
}

export interface CatchPointSummary {
  /** Sum of trial points (before the difficulty multiplier). */
  points: number;
  /** Presses within the cut-off. */
  hits: number;
  /** Presses beyond the cut-off. */
  off: number;
  misses: number;
  perfect: number;
  /** Mean / median size of the error over all presses, ms. */
  avgErrorMs: number;
  medianErrorMs: number;
  /** Median signed error, ms: negative means you tend to press early. */
  biasMs: number;
  early: number;
  late: number;
  bestErrorMs: number;
}

export function summarize(state: Pick<CatchPointState, 'records'>): CatchPointSummary {
  const pressed = state.records.filter((r) => r.errorMs != null).map((r) => r.errorMs as number);
  const abs = pressed.map(Math.abs);
  return {
    points: state.records.reduce((a, r) => a + r.points, 0),
    hits: state.records.filter((r) => r.kind === 'hit').length,
    off: state.records.filter((r) => r.kind === 'off').length,
    misses: state.records.filter((r) => r.kind === 'miss').length,
    perfect: abs.filter((e) => e <= PERFECT_MS).length,
    avgErrorMs: Math.round(mean(abs)),
    medianErrorMs: Math.round(median(abs)),
    biasMs: Math.round(median(pressed)),
    early: pressed.filter((e) => e < 0).length,
    late: pressed.filter((e) => e > 0).length,
    bestErrorMs: abs.length ? Math.min(...abs) : 0,
  };
}

/** "24 ms late", "8 ms early", "dead on". */
export function errorText(errorMs: number): string {
  if (errorMs === 0) return 'dead on';
  return `${Math.abs(errorMs)} ms ${errorMs < 0 ? 'early' : 'late'}`;
}

/** "You tend to press 23 ms late" style summary of the bias, or null when there's nothing to say. */
export function tendencyText(s: Pick<CatchPointSummary, 'biasMs' | 'early' | 'late'>): string | null {
  if (s.early + s.late === 0) return null;
  if (Math.abs(s.biasMs) < 10) return 'no clear lean early or late';
  return `you tend to press ${errorText(s.biasMs)}`;
}

/** The track's right edge: the ball is off the track past this. */
export const TRACK_END = TRACK_W + BALL_R;
