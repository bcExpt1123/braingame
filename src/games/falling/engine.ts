import { mean, round } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import { makeProblem, problemText, solution, type Op, type Problem } from '../quickmath/engine';
import { speedOf, type FallingSettings, type OpSet } from './settings';

/** Columns drops fall in. */
export const LANES = 4;
/** The level (speed and size of numbers) goes up by one after this many drops cleared. */
export const CLEARED_PER_LEVEL = 4;
export const MAX_LEVEL = 10;
/** Each level makes drops fall this much faster… */
export const FALL_FACTOR = 0.92;
/** …down to this. */
export const MIN_FALL_MS = 3500;
/** Wait before the first drop, and the longest wait when the screen is empty. */
export const LEAD_MS = 600;
/** Each drop is worth this × its level, and up to as much again for clearing it high up. */
export const POINTS_PER_LEVEL = 10;

const OPS_FOR: Record<OpSet, readonly Op[]> = { add: ['add'], addsub: ['add', 'sub'], muldiv: ['mul', 'div'], mixed: ['add', 'sub', 'mul', 'div'] };

export interface Drop {
  id: number;
  problem: Problem;
  answer: number;
  lane: number;
  /** Game-clock time it appeared at the top, ms. */
  spawnAt: number;
  /** How long it takes to reach the ground, ms. */
  fallMs: number;
  level: number;
}

export interface ClearRecord {
  dropId: number;
  text: string;
  answer: number;
  level: number;
  /** Time from the drop appearing to being cleared, ms. */
  timeMs: number;
  /** How far down it was, 0 (top) – 1 (ground). */
  depth: number;
  /** 10 × level. */
  base: number;
  /** Extra for clearing it high up: base × (1 − depth). */
  early: number;
}

export interface MissRecord {
  dropId: number;
  text: string;
  answer: number;
  level: number;
}

export interface FallingState {
  ops: OpSet;
  startFallMs: number;
  lives: number;
  livesLeft: number;
  drops: Drop[];
  nextId: number;
  nextSpawnAt: number;
  cleared: ClearRecord[];
  missed: MissRecord[];
  /** Answers that matched no drop. */
  wrong: number;
  over: boolean;
}

export function levelFor(cleared: number): number {
  return Math.min(MAX_LEVEL, 1 + Math.floor(cleared / CLEARED_PER_LEVEL));
}

export function fallMsFor(startFallMs: number, level: number): number {
  return Math.max(MIN_FALL_MS, Math.round(startFallMs * FALL_FACTOR ** (level - 1)));
}

/** Time between drops: about half a fall at level 1 (two on screen), down to under a quarter (four or five). */
export function spawnGapFor(fallMs: number, level: number): number {
  return Math.round(fallMs * Math.max(0.22, 0.5 - 0.03 * (level - 1)));
}

/** Numbers grow half as fast as the speed: Quick Math level 1 at levels 1–2, 2 at 3–4 … */
export const problemLevelFor = (level: number) => 1 + Math.floor((level - 1) / 2);

export function currentLevel(state: Pick<FallingState, 'cleared'>): number {
  return levelFor(state.cleared.length);
}

/** How far a drop has fallen at time `t`, 0 – 1. */
export function depthOf(drop: Pick<Drop, 'spawnAt' | 'fallMs'>, t: number): number {
  return Math.min(1, Math.max(0, (t - drop.spawnAt) / drop.fallMs));
}

export function createGame(settings: FallingSettings): FallingState {
  return {
    ops: settings.ops,
    startFallMs: speedOf(settings.speed).fallMs,
    lives: settings.lives,
    livesLeft: settings.lives,
    drops: [],
    nextId: 1,
    nextSpawnAt: LEAD_MS,
    cleared: [],
    missed: [],
    wrong: 0,
    over: false,
  };
}

/** A new drop, in a lane whose last drop has moved well down. Its answer differs from every drop on screen (after 30 tries a repeat is allowed; drops are always told apart by id). */
export function spawnDrop(state: FallingState, t: number, rng: Rng = Math.random): Drop {
  const level = currentLevel(state);
  const ops = OPS_FOR[state.ops];
  const taken = new Set(state.drops.map((d) => d.answer));
  let problem: Problem;
  let tries = 0;
  do problem = makeProblem(ops[randomInt(ops.length, rng)], problemLevelFor(level), 'c', rng);
  while (taken.has(solution(problem)) && ++tries < 30);
  // Prefer lanes with nothing near the top, so drops never overlap.
  const clear = Array.from({ length: LANES }, (_, i) => i).filter((lane) => state.drops.every((d) => d.lane !== lane || depthOf(d, t) > 0.35));
  const pool = clear.length ? clear : Array.from({ length: LANES }, (_, i) => i);
  return { id: state.nextId, problem, answer: solution(problem), lane: pool[randomInt(pool.length, rng)], spawnAt: t, fallMs: fallMsFor(state.startFallMs, level), level };
}

/**
 * Moves the game to time `t`: drops that reached the ground are missed (each costs a life, in the
 * order they landed), then a new drop appears if one is due. An empty screen never waits long.
 */
export function step(state: FallingState, t: number, rng: Rng = Math.random): { state: FallingState; landed: MissRecord[]; spawned?: Drop } {
  if (state.over) return { state, landed: [] };
  const landedDrops = state.drops.filter((d) => t >= d.spawnAt + d.fallMs).sort((a, b) => a.spawnAt + a.fallMs - (b.spawnAt + b.fallMs));
  let s = state;
  const landed: MissRecord[] = [];
  for (const d of landedDrops) {
    const rec = { dropId: d.id, text: `${dropText(d.problem)} = ${d.answer}`, answer: d.answer, level: d.level };
    landed.push(rec);
    const livesLeft = s.livesLeft - 1;
    s = { ...s, drops: s.drops.filter((x) => x.id !== d.id), missed: [...s.missed, rec], livesLeft, over: livesLeft <= 0 };
    if (s.over) return { state: s, landed };
  }
  if (s.drops.length === 0 && s.nextSpawnAt > t + LEAD_MS) s = { ...s, nextSpawnAt: t + LEAD_MS };
  if (t < s.nextSpawnAt) return { state: s, landed };
  const drop = spawnDrop(s, t, rng);
  s = { ...s, drops: [...s.drops, drop], nextId: s.nextId + 1, nextSpawnAt: t + spawnGapFor(drop.fallMs, drop.level) };
  return { state: s, landed, spawned: drop };
}

/** True when the typed text clears a drop and can't be the start of another drop's longer answer, so it can go without Enter. */
export function canAutoSubmit(state: Pick<FallingState, 'drops'>, entry: string): boolean {
  if (!entry) return false;
  const answers = state.drops.map((d) => String(d.answer));
  return answers.includes(entry) && !answers.some((a) => a.length > entry.length && a.startsWith(entry));
}

/** Clears the lowest drop with this answer; an answer no drop has counts as wrong. */
export function submit(state: FallingState, value: number, t: number): { state: FallingState; outcome: 'cleared' | 'wrong' | 'ignored'; record?: ClearRecord } {
  if (state.over || !Number.isFinite(value)) return { state, outcome: 'ignored' };
  const match = state.drops.filter((d) => d.answer === value).sort((a, b) => a.spawnAt + a.fallMs - (b.spawnAt + b.fallMs))[0];
  if (!match) return { state: { ...state, wrong: state.wrong + 1 }, outcome: 'wrong' };
  const depth = depthOf(match, t);
  const base = POINTS_PER_LEVEL * match.level;
  const record: ClearRecord = {
    dropId: match.id,
    text: `${dropText(match.problem)} = ${match.answer}`,
    answer: match.answer,
    level: match.level,
    timeMs: Math.max(0, Math.round(t - match.spawnAt)),
    depth: round(depth, 2),
    base,
    early: Math.round(base * (1 - depth)),
  };
  return { state: { ...state, drops: state.drops.filter((d) => d.id !== match.id), cleared: [...state.cleared, record] }, outcome: 'cleared', record };
}

export interface FallingSummary {
  cleared: number;
  missed: number;
  wrong: number;
  /** Percent of answers that cleared a drop. */
  accuracy: number;
  /** Σ 10 × level over drops cleared. */
  basePoints: number;
  /** Σ early bonus over drops cleared. */
  earlyPoints: number;
  maxLevel: number;
  /** Mean time from a drop appearing to clearing it, ms. */
  meanTimeMs: number;
}

export function summarize(state: Pick<FallingState, 'cleared' | 'missed' | 'wrong'>): FallingSummary {
  const n = state.cleared.length;
  return {
    cleared: n,
    missed: state.missed.length,
    wrong: state.wrong,
    accuracy: n + state.wrong ? round((n / (n + state.wrong)) * 100) : 0,
    basePoints: state.cleared.reduce((s, c) => s + c.base, 0),
    earlyPoints: state.cleared.reduce((s, c) => s + c.early, 0),
    maxLevel: Math.max(levelFor(n), ...state.cleared.map((c) => c.level), ...state.missed.map((m) => m.level)),
    meanTimeMs: n ? Math.round(mean(state.cleared.map((c) => c.timeMs))) : 0,
  };
}

/** "12 + 7" (the problem without "= ?"), for a drop. */
export function dropText(p: Problem): string {
  return problemText(p).replace(/ = \?$/, '');
}
