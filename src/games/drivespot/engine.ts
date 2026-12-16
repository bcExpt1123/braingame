import { type Rng } from '../../core/utils/random';
import { frequencyOf, speedOf, type DriveSpotSettings } from './settings';

/**
 * The world, in view units. The view is 300 × 400 and the car sits at CAR_Y. Things on the road live at a
 * track distance z; one that is d = z − s ahead of the car (s = distance driven) is drawn at y = CAR_Y − d.
 */
export const VIEW_W = 300;
export const VIEW_H = 400;
export const CAR_Y = 330;
export const CAR_HALF_W = 9;
export const ROAD_HALF = 45;
/** Signs stand this far from the road's middle, on either side. */
export const SIGN_OFFSET = ROAD_HALF + 24;
export const SIGN_R = 13;
/** New signs appear just above the top of the view. */
export const SPAWN_AHEAD = CAR_Y + SIGN_R + 6;
/** A sign is gone once it is this far behind the car (off the bottom of the view). */
export const PASS_BEHIND = VIEW_H - CAR_Y + SIGN_R + 4;
/** No signs for the first 1.5 s. */
export const LEAD_MS = 1500;
/** The world moves in fixed steps, so it plays the same at any frame rate. */
export const STEP_MS = 1000 / 120;
/** The car turns faster than the road ever bends, so a curve can always be followed. */
export const STEER_EXTRA = 50;
/** Share of signs that match the target. */
export const TARGET_SHARE = 0.35;

/** The road's middle: two slow waves, eased in over the first 400 units so the drive starts straight. */
const WAVES = [
  { amp: 48, len: 150 },
  { amp: 18, len: 70 },
] as const;
const EASE_IN = 400;

export const SHAPES = ['circle', 'triangle', 'square', 'diamond'] as const;
export const COLORS = ['red', 'blue', 'green', 'amber'] as const;
export type Shape = (typeof SHAPES)[number];
export type Color = (typeof COLORS)[number];
export interface Look {
  shape: Shape;
  color: Color;
}
export type Side = 'left' | 'right';

export type SignStatus = 'live' | 'caught' | 'wrong' | 'missed' | 'ignored';

export interface Sign {
  id: number;
  /** Track distance where the sign stands. */
  z: number;
  side: Side;
  look: Look;
  isTarget: boolean;
  spawnMs: number;
  status: SignStatus;
}

export interface DriveState {
  /** Phases of the road's waves (the road is different every drive). */
  phases: number[];
  target: Look;
  /** Distance driven. */
  s: number;
  playedMs: number;
  /** The car's x. */
  x: number;
  offRoad: boolean;
  offSinceMs: number;
  onRoadMs: number;
  exits: number;
  signs: Sign[];
  nextSpawnMs: number;
  nextId: number;
  caught: number;
  wrong: number;
  missed: number;
  ignored: number;
  /** Time from a target appearing to its catch, ms. */
  catchMs: number[];
}

export type DriveEvent =
  | { type: 'sign'; sign: Sign; result: 'caught' | 'wrong' | 'missed' | 'ignored'; afterMs: number }
  | { type: 'left_road'; atMs: number }
  | { type: 'back_on_road'; offMs: number };

export function sameLook(a: Look, b: Look): boolean {
  return a.shape === b.shape && a.color === b.color;
}

function pickOf<T>(list: readonly T[], rng: Rng, not?: T): T {
  const pool = not === undefined ? list : list.filter((v) => v !== not);
  return pool[Math.floor(rng() * pool.length)];
}

/** A sign: about a third match the target; most others share its shape or its color, so a glance isn't enough. */
export function makeLook(target: Look, rng: Rng = Math.random): Look {
  const r = rng();
  if (r < TARGET_SHARE) return target;
  const k = (r - TARGET_SHARE) / (1 - TARGET_SHARE);
  if (k < 0.45) return { shape: target.shape, color: pickOf(COLORS, rng, target.color) };
  if (k < 0.85) return { shape: pickOf(SHAPES, rng, target.shape), color: target.color };
  return { shape: pickOf(SHAPES, rng, target.shape), color: pickOf(COLORS, rng, target.color) };
}

export function roadCenter(state: Pick<DriveState, 'phases'>, z: number): number {
  const ease = Math.min(1, Math.max(0, z) / EASE_IN);
  let c = 0;
  WAVES.forEach((w, i) => {
    c += w.amp * Math.sin(z / w.len + state.phases[i]);
  });
  return VIEW_W / 2 + ease * c;
}

/** Where a sign stands on screen. */
export function signPos(state: DriveState, sign: Sign): { x: number; y: number } {
  const y = CAR_Y - (sign.z - state.s);
  const c = roadCenter(state, sign.z);
  return { x: c + (sign.side === 'left' ? -SIGN_OFFSET : SIGN_OFFSET), y };
}

/** Distance of the car's middle from the road's middle, as a share of the half width (over 1 = off the road). */
export function laneOffset(state: DriveState): number {
  return (state.x - roadCenter(state, state.s)) / ROAD_HALF;
}

function spawnGap(settings: DriveSpotSettings, rng: Rng): number {
  const f = frequencyOf(settings);
  return (f.minSec + rng() * (f.maxSec - f.minSec)) * 1000;
}

export function createGame(_settings: DriveSpotSettings, rng: Rng = Math.random): DriveState {
  const phases = WAVES.map(() => rng() * Math.PI * 2);
  return {
    phases,
    target: { shape: pickOf(SHAPES, rng), color: pickOf(COLORS, rng) },
    s: 0,
    playedMs: 0,
    x: VIEW_W / 2,
    offRoad: false,
    offSinceMs: 0,
    onRoadMs: 0,
    exits: 0,
    signs: [],
    nextSpawnMs: LEAD_MS,
    nextId: 1,
    caught: 0,
    wrong: 0,
    missed: 0,
    ignored: 0,
    catchMs: [],
  };
}

export interface AdvanceOptions {
  /** Reduced motion: the speed is capped. */
  capped?: boolean;
  rng?: Rng;
}

/**
 * Moves the world on by `dt` ms (in fixed steps) with the car steering `steer` (−1 left, 0 straight, 1 right).
 * Stops at the end of the drive.
 */
export function advance(state: DriveState, dt: number, steer: number, settings: DriveSpotSettings, opts: AdvanceOptions = {}): { state: DriveState; events: DriveEvent[] } {
  const rng = opts.rng ?? Math.random;
  const v = speedOf(settings, opts.capped) / 1000;
  const steerV = v + STEER_EXTRA / 1000;
  const endMs = settings.lengthSec * 1000;
  const st: DriveState = { ...state, signs: state.signs.slice(), catchMs: state.catchMs };
  const events: DriveEvent[] = [];
  let left = Math.min(dt, endMs - st.playedMs);
  const dir = Math.sign(steer);
  while (left > 1e-6) {
    const h = Math.min(STEP_MS, left);
    left -= h;
    st.playedMs += h;
    st.s += v * h;
    st.x = Math.min(VIEW_W - CAR_HALF_W, Math.max(CAR_HALF_W, st.x + dir * steerV * h));

    const off = Math.abs(laneOffset(st)) > 1;
    if (off && !st.offRoad) {
      st.offRoad = true;
      st.offSinceMs = st.playedMs;
      st.exits += 1;
      events.push({ type: 'left_road', atMs: Math.round(st.playedMs) });
    } else if (!off && st.offRoad) {
      st.offRoad = false;
      events.push({ type: 'back_on_road', offMs: Math.round(st.playedMs - st.offSinceMs) });
    }
    if (!off) st.onRoadMs += h;

    if (st.playedMs >= st.nextSpawnMs) {
      const look = makeLook(st.target, rng);
      st.signs.push({
        id: st.nextId,
        z: st.s + SPAWN_AHEAD,
        side: rng() < 0.5 ? 'left' : 'right',
        look,
        isTarget: sameLook(look, st.target),
        spawnMs: st.playedMs,
        status: 'live',
      });
      st.nextId += 1;
      st.nextSpawnMs = st.playedMs + spawnGap(settings, rng);
    }

    // Signs that have scrolled off the bottom: a live target was missed, a live other sign was rightly left alone.
    const keep: Sign[] = [];
    for (const sg of st.signs) {
      if (st.s - sg.z <= PASS_BEHIND) {
        keep.push(sg);
        continue;
      }
      if (sg.status === 'live') {
        const result = sg.isTarget ? 'missed' : 'ignored';
        if (result === 'missed') st.missed += 1;
        else st.ignored += 1;
        events.push({ type: 'sign', sign: { ...sg, status: result }, result, afterMs: Math.round(st.playedMs - sg.spawnMs) });
      }
    }
    st.signs = keep;
  }
  return { state: st, events };
}

export function isOver(state: DriveState, settings: DriveSpotSettings): boolean {
  return state.playedMs >= settings.lengthSec * 1000 - 1e-6;
}

/** Tapping a sign: a live target is caught, a live other sign is a wrong tap. Anything else is ignored. */
export function tapSign(state: DriveState, id: number): { state: DriveState; event?: DriveEvent } {
  const i = state.signs.findIndex((s) => s.id === id);
  const sg = state.signs[i];
  if (!sg || sg.status !== 'live') return { state };
  const y = CAR_Y - (sg.z - state.s);
  if (y < -SIGN_R) return { state }; // not on screen yet
  const status = sg.isTarget ? 'caught' : 'wrong';
  const signs = state.signs.slice();
  signs[i] = { ...sg, status };
  const afterMs = Math.round(state.playedMs - sg.spawnMs);
  const next: DriveState =
    status === 'caught' ? { ...state, signs, caught: state.caught + 1, catchMs: [...state.catchMs, afterMs] } : { ...state, signs, wrong: state.wrong + 1 };
  return { state: next, event: { type: 'sign', sign: signs[i], result: status, afterMs } };
}

/** The live sign nearest the car that is on screen (for the keyboard), if any. */
export function nearestLiveSign(state: DriveState): Sign | undefined {
  let best: Sign | undefined;
  for (const sg of state.signs) {
    if (sg.status !== 'live') continue;
    const y = CAR_Y - (sg.z - state.s);
    if (y < SIGN_R || y > VIEW_H) continue;
    if (!best || sg.z < best.z) best = sg;
  }
  return best;
}

/** Ends the drive: an off-road stretch still going is closed. */
export function finishDrive(state: DriveState): { state: DriveState; events: DriveEvent[] } {
  if (!state.offRoad) return { state, events: [] };
  return { state: { ...state, offRoad: false }, events: [{ type: 'back_on_road', offMs: Math.round(state.playedMs - state.offSinceMs) }] };
}

export interface DriveSummary {
  caught: number;
  /** Targets that went by: caught + missed. */
  targets: number;
  missed: number;
  wrong: number;
  /** Share of targets caught, %. */
  catchRate: number;
  /** Share of time on the road, %. */
  onRoadPct: number;
  exits: number;
  /** Median time from a target appearing to its catch, ms (0 when none). */
  medianCatchMs: number;
}

function median(xs: number[]): number {
  if (!xs.length) return 0;
  const a = xs.slice().sort((p, q) => p - q);
  const m = Math.floor(a.length / 2);
  return Math.round(a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2);
}

export function summarize(state: DriveState): DriveSummary {
  const targets = state.caught + state.missed;
  return {
    caught: state.caught,
    targets,
    missed: state.missed,
    wrong: state.wrong,
    catchRate: targets ? Math.round((state.caught / targets) * 100) : 0,
    onRoadPct: state.playedMs ? Math.round((state.onRoadMs / state.playedMs) * 100) : 100,
    exits: state.exits,
    medianCatchMs: median(state.catchMs),
  };
}
