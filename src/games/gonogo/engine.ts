import { mean, median, round } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { GAP_MAX_MS, GAP_MIN_MS, type GoNoGoSettings, type StimulusSet } from './settings';

export type ShapeId = 'circle' | 'square' | 'triangle' | 'diamond' | 'star';
export type ColorId = 'green' | 'red' | 'accent';

/** No-go shapes in the shapes set; the go shape is always the star. */
export const NOGO_SHAPES: ShapeId[] = ['circle', 'square', 'triangle', 'diamond'];

export interface Trial {
  go: boolean;
  shape: ShapeId;
  color: ColorId;
  /** Blank gap before the item, ms. */
  gapMs: number;
}

export type TrialResult = 'hit' | 'miss' | 'false_alarm' | 'correct_rejection';

export interface Response {
  result: TrialResult;
  /** Time from the item appearing to the tap; null when there was no tap. */
  rtMs: number | null;
}

export interface GoNoGoState {
  trials: Trial[];
  responses: Response[];
  /** Taps during the blank gap, before any item was up. They count for nothing but are tracked. */
  early: number;
}

/** What the target looks like, for the on-screen legend. */
export function goStimulus(set: StimulusSet): Pick<Trial, 'shape' | 'color'> {
  return set === 'colors' ? { shape: 'circle', color: 'green' } : { shape: 'star', color: 'accent' };
}

function stimulus(set: StimulusSet, go: boolean, rng: Rng): Pick<Trial, 'shape' | 'color'> {
  if (go) return goStimulus(set);
  if (set === 'colors') return { shape: 'circle', color: 'red' };
  return { shape: NOGO_SHAPES[randomInt(NOGO_SHAPES.length, rng)], color: 'accent' };
}

/**
 * Exactly round(trials × go%) go trials in random order. The first trial is always a go trial
 * (a no-go before any habit has formed tests nothing), and no-go trials never come more than 3 in a row.
 */
export function buildTrials(settings: GoNoGoSettings, rng: Rng = Math.random): Trial[] {
  const goCount = Math.round((settings.trials * settings.goPct) / 100);
  let flags: boolean[];
  do {
    flags = shuffle(
      Array.from({ length: settings.trials }, (_, i) => i < goCount),
      rng,
    );
  } while (!flags[0] || hasRun(flags, false, 4));
  return flags.map((go) => ({
    go,
    ...stimulus(settings.set, go, rng),
    gapMs: GAP_MIN_MS + randomInt(GAP_MAX_MS - GAP_MIN_MS + 1, rng),
  }));
}

function hasRun(flags: boolean[], value: boolean, length: number): boolean {
  let run = 0;
  for (const f of flags) {
    run = f === value ? run + 1 : 0;
    if (run >= length) return true;
  }
  return false;
}

export function createGame(settings: GoNoGoSettings, rng: Rng = Math.random): GoNoGoState {
  return { trials: buildTrials(settings, rng), responses: [], early: 0 };
}

export function currentTrial(state: GoNoGoState): Trial | undefined {
  return state.trials[state.responses.length];
}

export function isDone(state: GoNoGoState): boolean {
  return state.responses.length >= state.trials.length;
}

function record(state: GoNoGoState, response: Response) {
  const next = { ...state, responses: [...state.responses, response] };
  return { state: next, response, done: isDone(next) };
}

/** A tap while the current item is up: a hit on go, a false alarm on no-go. Either ends the trial. */
export function tap(state: GoNoGoState, rtMs: number) {
  const trial = currentTrial(state);
  if (!trial) return { state, response: undefined, done: true };
  return record(state, { result: trial.go ? 'hit' : 'false_alarm', rtMs: Math.max(0, Math.round(rtMs)) });
}

/** The item's time ran out with no tap: a miss on go, a correct hold on no-go. */
export function timeout(state: GoNoGoState) {
  const trial = currentTrial(state);
  if (!trial) return { state, response: undefined, done: true };
  return record(state, { result: trial.go ? 'miss' : 'correct_rejection', rtMs: null });
}

/** A tap during the blank gap. */
export function earlyTap(state: GoNoGoState): GoNoGoState {
  return isDone(state) ? state : { ...state, early: state.early + 1 };
}

export interface GoNoGoSummary {
  hits: number;
  misses: number;
  falseAlarms: number;
  correctRejections: number;
  early: number;
  /** Percent of go trials tapped. */
  goAccuracy: number;
  /** Percent of no-go trials held back on: the impulse-control number. */
  inhibition: number;
  /** Reaction times of hits, ms. */
  meanRtMs: number;
  medianRtMs: number;
}

export function summarize(state: Pick<GoNoGoState, 'responses' | 'early'>): GoNoGoSummary {
  const count = (r: TrialResult) => state.responses.filter((x) => x.result === r).length;
  const hits = count('hit');
  const misses = count('miss');
  const falseAlarms = count('false_alarm');
  const correctRejections = count('correct_rejection');
  const rts = state.responses.filter((r) => r.result === 'hit').map((r) => r.rtMs ?? 0);
  const pct = (a: number, b: number) => (a + b ? round((a / (a + b)) * 100) : 0);
  return {
    hits,
    misses,
    falseAlarms,
    correctRejections,
    early: state.early,
    goAccuracy: pct(hits, misses),
    inhibition: pct(correctRejections, falseAlarms),
    meanRtMs: Math.round(mean(rts)),
    medianRtMs: Math.round(median(rts)),
  };
}

export function stimulusName(t: Pick<Trial, 'shape' | 'color'>): string {
  return t.color === 'accent' ? t.shape : `${t.color} ${t.shape}`;
}
