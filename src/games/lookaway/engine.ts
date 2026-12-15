import { median } from '../../core/trials/stats';
import { shuffle, type Rng } from '../../core/utils/random';
import { rulesOf, type LookAwaySettings, type Rule } from './settings';

/*
 * Each trial: keep your eyes on the middle; a cue flashes on one side; then a small arrow shows
 * briefly, on the same side ("toward") or the other side ("away"), and is covered by a mask. Say
 * which way it pointed. The arrow's display time adapts per rule: shorter after a right answer,
 * longer after a wrong one or no answer.
 */

export type Side = 'left' | 'right';
export type Dir = 'up' | 'down' | 'left' | 'right';
export const DIRS: Dir[] = ['up', 'down', 'left', 'right'];

/** Fixation before the cue: 1 s plus up to 1 s, so the cue can't be timed. */
export const FIXATION_MIN_MS = 1000;
export const FIXATION_SPREAD_MS = 1000;
/** The cue flash. */
export const CUE_MS = 150;
/** Blank between the cue and the arrow. */
export const GAP_MS = 50;
/** No answer this long after the arrow appears is a timeout. */
export const RESPONSE_LIMIT_MS = 3000;

/** Display time limits, ms. About two frames at 60 Hz is the shortest a screen can reliably show. */
export const MIN_DISPLAY_MS = 33;
export const MAX_DISPLAY_MS = 1000;
/** After a right answer the display time is multiplied by this; after a wrong one or a timeout, by MISS_FACTOR. */
export const HIT_FACTOR = 0.85;
export const MISS_FACTOR = 1.25;

export interface Trial {
  rule: Rule;
  cueSide: Side;
  dir: Dir;
  fixationMs: number;
}

export type Result = 'correct' | 'wrong' | 'timeout';

export interface TrialRecord {
  rule: Rule;
  cueSide: Side;
  dir: Dir;
  answer: Dir | null;
  result: Result;
  /** Arrow on → answer, ms; null for a timeout. */
  rtMs: number | null;
  /** The display time asked for on this trial. */
  displayMs: number;
}

export interface LookAwayState {
  trials: Trial[];
  records: TrialRecord[];
  /** Current display time for each rule, ms. */
  display: Record<Rule, number>;
}

export const arrowSide = (t: Pick<Trial, 'rule' | 'cueSide'>): Side => (t.rule === 'toward' ? t.cueSide : t.cueSide === 'left' ? 'right' : 'left');

export function randomFixation(rng: Rng = Math.random): number {
  return Math.round(FIXATION_MIN_MS + rng() * FIXATION_SPREAD_MS);
}

/**
 * Rules, cue sides and arrow directions each come up equally often (as near as the count allows),
 * in random order, and independently of one another.
 */
export function buildTrials(settings: LookAwaySettings, rng: Rng = Math.random): Trial[] {
  const n = settings.trials;
  const rules = rulesOf(settings.mode);
  const even = <T,>(items: readonly T[]) => shuffle(Array.from({ length: n }, (_, i) => items[i % items.length]), rng);
  const ruleList = even(rules);
  const sides = even<Side>(['left', 'right']);
  const dirs = even(DIRS);
  return ruleList.map((rule, i) => ({ rule, cueSide: sides[i], dir: dirs[i], fixationMs: randomFixation(rng) }));
}

export function createGame(settings: LookAwaySettings, rng: Rng = Math.random): LookAwayState {
  return {
    trials: buildTrials(settings, rng),
    records: [],
    display: { toward: settings.startDisplayMs, away: settings.startDisplayMs },
  };
}

export function currentTrial(state: LookAwayState): Trial | undefined {
  return state.trials[state.records.length];
}

export function isDone(state: LookAwayState): boolean {
  return state.records.length >= state.trials.length;
}

/** The next display time after a right (or not right) answer. */
export function nextDisplay(ms: number, correct: boolean): number {
  const next = Math.round(ms * (correct ? HIT_FACTOR : MISS_FACTOR));
  return Math.min(MAX_DISPLAY_MS, Math.max(MIN_DISPLAY_MS, next));
}

function record(state: LookAwayState, answer: Dir | null, rtMs: number | null) {
  const trial = currentTrial(state);
  if (!trial) throw new Error('No trial in progress');
  const result: Result = answer == null ? 'timeout' : answer === trial.dir ? 'correct' : 'wrong';
  const displayMs = state.display[trial.rule];
  const rec: TrialRecord = { rule: trial.rule, cueSide: trial.cueSide, dir: trial.dir, answer, result, rtMs: rtMs == null ? null : Math.round(rtMs), displayMs };
  const next: LookAwayState = {
    ...state,
    records: [...state.records, rec],
    display: { ...state.display, [trial.rule]: nextDisplay(displayMs, result === 'correct') },
  };
  return { state: next, record: rec, done: isDone(next) };
}

/** An answer `rtMs` after the arrow appeared. */
export function answer(state: LookAwayState, dir: Dir, rtMs: number) {
  return record(state, dir, rtMs);
}

/** No answer within RESPONSE_LIMIT_MS. */
export function timeout(state: LookAwayState) {
  return record(state, null, null);
}

/** Gives the current trial a fresh fixation time, so a replay after a pause can't be timed. */
export function rerollFixation(state: LookAwayState, rng: Rng = Math.random): LookAwayState {
  const i = state.records.length;
  if (i >= state.trials.length) return state;
  const trials = state.trials.slice();
  trials[i] = { ...trials[i], fixationMs: randomFixation(rng) };
  return { ...state, trials };
}

/** Points for a right answer: 10 + 2000 ÷ display time, at most 60 in all. */
export const BASE_POINTS = 10;
export const SPEED_POINTS_NUMERATOR = 2000;
export const MAX_SPEED_POINTS = 50;
export function pointsFor(displayMs: number): number {
  return BASE_POINTS + Math.min(MAX_SPEED_POINTS, Math.round(SPEED_POINTS_NUMERATOR / Math.max(1, displayMs)));
}

export interface RuleSummary {
  trials: number;
  correct: number;
  /** Percent right. */
  accuracy: number;
  /** Display time the rule ended on, ms. */
  finalDisplayMs: number;
  /** Shortest display time answered right, ms (0 if none). */
  bestDisplayMs: number;
  /** Median time to a right answer, ms (0 if none). */
  medianRtMs: number;
}

export interface LookAwaySummary {
  correct: number;
  wrong: number;
  timeouts: number;
  accuracy: number;
  /** Sum of points for right answers. */
  correctPoints: number;
  medianRtMs: number;
  toward: RuleSummary | null;
  away: RuleSummary | null;
}

function ruleSummary(state: LookAwayState, rule: Rule): RuleSummary | null {
  const rs = state.records.filter((r) => r.rule === rule);
  if (!rs.length && !state.trials.some((t) => t.rule === rule)) return null;
  const right = rs.filter((r) => r.result === 'correct');
  return {
    trials: rs.length,
    correct: right.length,
    accuracy: rs.length ? Math.round((right.length / rs.length) * 100) : 0,
    finalDisplayMs: state.display[rule],
    bestDisplayMs: right.length ? Math.min(...right.map((r) => r.displayMs)) : 0,
    medianRtMs: Math.round(median(right.map((r) => r.rtMs ?? 0))),
  };
}

export function summarize(state: LookAwayState): LookAwaySummary {
  const right = state.records.filter((r) => r.result === 'correct');
  return {
    correct: right.length,
    wrong: state.records.filter((r) => r.result === 'wrong').length,
    timeouts: state.records.filter((r) => r.result === 'timeout').length,
    accuracy: state.records.length ? Math.round((right.length / state.records.length) * 100) : 0,
    correctPoints: right.reduce((a, r) => a + pointsFor(r.displayMs), 0),
    medianRtMs: Math.round(median(right.map((r) => r.rtMs ?? 0))),
    toward: ruleSummary(state, 'toward'),
    away: ruleSummary(state, 'away'),
  };
}

export const ARROW_GLYPH: Record<Dir, string> = { up: '↑', down: '↓', left: '←', right: '→' };
