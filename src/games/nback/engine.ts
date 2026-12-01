import { mean, round } from '../../core/trials/stats';
import { pickUnique, randomInt, type Rng } from '../../core/utils/random';
import { MAX_N, MIN_N, type NBackSettings } from './settings';

/** Letters chosen to look and sound different from each other. */
export const LETTERS = ['C', 'H', 'K', 'L', 'Q', 'R', 'S', 'T'] as const;
/** Cells of the 3×3 grid (row-major), without the center, which holds the fixation dot. */
export const POSITIONS = [0, 1, 2, 3, 5, 6, 7, 8] as const;
/** Both stimulus kinds use 8 items; an item is an index into LETTERS or POSITIONS. */
export const ITEM_COUNT = 8;

/** A block has this many trials plus N (the first N can never match). */
export const BASE_TRIALS = 20;
export const TARGETS_PER_BLOCK = 6;
/** Adaptive rule: at most this many errors in a block moves N up… */
export const UP_MAX_ERRORS = 2;
/** …and at least this many moves it down. */
export const DOWN_MIN_ERRORS = 6;

export type TrialResult = 'hit' | 'miss' | 'false_alarm' | 'correct_rejection';
export type LevelChange = 'up' | 'down' | 'same';

export interface Trial {
  item: number;
  /** True when the item is the same as the one N trials back. */
  target: boolean;
}

export interface TrialRecord {
  result: TrialResult;
  /** Time from the item appearing to the press; null when there was no press. */
  rtMs: number | null;
}

export interface BlockResult {
  n: number;
  hits: number;
  misses: number;
  falseAlarms: number;
  correctRejections: number;
  /** Reaction times of hits, ms. */
  hitRts: number[];
}

export interface NBackState {
  adaptive: boolean;
  totalBlocks: number;
  /** N of the current block. */
  n: number;
  trials: Trial[];
  /** One record per finished trial of the current block. */
  records: TrialRecord[];
  /** Press on the current trial, if any (one press per trial counts). */
  pressRtMs: number | null;
  /** Finished blocks. */
  blocks: BlockResult[];
}

export const blockLength = (n: number) => BASE_TRIALS + n;

/**
 * Builds one block: BASE_TRIALS + N items, exactly TARGETS_PER_BLOCK of which match the item N back.
 * Every other item is chosen to differ from the item N back, so there are no accidental matches.
 */
export function buildBlock(n: number, rng: Rng = Math.random): Trial[] {
  const length = blockLength(n);
  const eligible = Array.from({ length: length - n }, (_, i) => i + n);
  const targets = new Set(pickUnique(eligible, TARGETS_PER_BLOCK, rng));
  const trials: Trial[] = [];
  for (let i = 0; i < length; i++) {
    if (targets.has(i)) {
      trials.push({ item: trials[i - n].item, target: true });
      continue;
    }
    const back = i >= n ? trials[i - n].item : -1;
    let item: number;
    do item = randomInt(ITEM_COUNT, rng);
    while (item === back);
    trials.push({ item, target: false });
  }
  return trials;
}

export function createGame(settings: NBackSettings, rng: Rng = Math.random): NBackState {
  return {
    adaptive: settings.adaptive,
    totalBlocks: settings.blocks,
    n: settings.startN,
    trials: buildBlock(settings.startN, rng),
    records: [],
    pressRtMs: null,
    blocks: [],
  };
}

export function isDone(state: NBackState): boolean {
  return state.blocks.length >= state.totalBlocks;
}

export function currentTrial(state: NBackState): Trial | undefined {
  return isDone(state) ? undefined : state.trials[state.records.length];
}

/** Index of the current trial within its block. */
export const trialIndex = (state: NBackState) => state.records.length;

export const blockErrors = (b: Pick<BlockResult, 'misses' | 'falseAlarms'>) => b.misses + b.falseAlarms;

/** N for the next block under the adaptive rule (or unchanged when the rule is off). */
export function nextLevel(n: number, errors: number, adaptive: boolean): number {
  if (!adaptive) return n;
  if (errors <= UP_MAX_ERRORS) return Math.min(MAX_N, n + 1);
  if (errors >= DOWN_MIN_ERRORS) return Math.max(MIN_N, n - 1);
  return n;
}

/** Registers a "match" press on the current trial. Only the first press of a trial counts. */
export function press(
  state: NBackState,
  rtMs: number,
): { state: NBackState; outcome: 'hit' | 'false_alarm' | 'ignored' } {
  const trial = currentTrial(state);
  if (!trial || state.pressRtMs != null) return { state, outcome: 'ignored' };
  return {
    state: { ...state, pressRtMs: Math.max(0, Math.round(rtMs)) },
    outcome: trial.target ? 'hit' : 'false_alarm',
  };
}

export function classify(target: boolean, pressed: boolean): TrialResult {
  if (target) return pressed ? 'hit' : 'miss';
  return pressed ? 'false_alarm' : 'correct_rejection';
}

export function blockResult(n: number, records: readonly TrialRecord[]): BlockResult {
  const count = (r: TrialResult) => records.filter((x) => x.result === r).length;
  return {
    n,
    hits: count('hit'),
    misses: count('miss'),
    falseAlarms: count('false_alarm'),
    correctRejections: count('correct_rejection'),
    hitRts: records.filter((x) => x.result === 'hit').map((x) => x.rtMs ?? 0),
  };
}

export interface BlockEnd {
  result: BlockResult;
  /** N of the next block (same as result.n after the last block). */
  nextN: number;
  change: LevelChange;
}

/**
 * Closes the current trial: scores it, moves on, and at the end of a block records the block,
 * applies the adaptive rule and builds the next block.
 */
export function endTrial(
  state: NBackState,
  rng: Rng = Math.random,
): { state: NBackState; trial?: Trial; record?: TrialRecord; blockEnd?: BlockEnd } {
  const trial = currentTrial(state);
  if (!trial) return { state };
  const record: TrialRecord = { result: classify(trial.target, state.pressRtMs != null), rtMs: state.pressRtMs };
  const records = [...state.records, record];
  if (records.length < state.trials.length) {
    return { state: { ...state, records, pressRtMs: null }, trial, record };
  }
  const result = blockResult(state.n, records);
  const blocks = [...state.blocks, result];
  const last = blocks.length >= state.totalBlocks;
  const nextN = last ? state.n : nextLevel(state.n, blockErrors(result), state.adaptive);
  const change: LevelChange = nextN > state.n ? 'up' : nextN < state.n ? 'down' : 'same';
  const next: NBackState = last
    ? { ...state, records, pressRtMs: null, blocks }
    : { ...state, n: nextN, trials: buildBlock(nextN, rng), records: [], pressRtMs: null, blocks };
  return { state: next, trial, record, blockEnd: { result, nextN, change } };
}

export interface NBackSummary {
  blocks: number;
  hits: number;
  misses: number;
  falseAlarms: number;
  correctRejections: number;
  /** Percent of trials answered right (hits + correct rejections). */
  accuracy: number;
  /** Mean reaction time of hits, ms. */
  meanRtMs: number;
  maxN: number;
  /** Average N over the finished blocks, one decimal. */
  meanN: number;
  /** Σ N over all hits, and over all false alarms: what the score is built from. */
  hitLevels: number;
  falseAlarmLevels: number;
}

export function summarize(blocks: readonly BlockResult[]): NBackSummary {
  const sum = (f: (b: BlockResult) => number) => blocks.reduce((s, b) => s + f(b), 0);
  const hits = sum((b) => b.hits);
  const correctRejections = sum((b) => b.correctRejections);
  const total = sum((b) => b.hits + b.misses + b.falseAlarms + b.correctRejections);
  const rts = blocks.flatMap((b) => b.hitRts);
  return {
    blocks: blocks.length,
    hits,
    misses: sum((b) => b.misses),
    falseAlarms: sum((b) => b.falseAlarms),
    correctRejections,
    accuracy: total ? round(((hits + correctRejections) / total) * 100) : 0,
    meanRtMs: rts.length ? Math.round(mean(rts)) : 0,
    maxN: blocks.length ? Math.max(...blocks.map((b) => b.n)) : 0,
    meanN: blocks.length ? round(mean(blocks.map((b) => b.n)), 1) : 0,
    hitLevels: sum((b) => b.hits * b.n),
    falseAlarmLevels: sum((b) => b.falseAlarms * b.n),
  };
}

export function itemLabel(kind: NBackSettings['stimulus'], item: number): string {
  if (kind === 'letter') return LETTERS[item] ?? '?';
  const cell = POSITIONS[item];
  if (cell == null) return '?';
  const rows = ['top', 'middle', 'bottom'];
  const cols = ['left', 'center', 'right'];
  const r = rows[Math.floor(cell / 3)];
  const c = cols[cell % 3];
  return r === 'middle' ? `middle ${c}` : c === 'center' ? `${r} center` : `${r} ${c}`;
}
