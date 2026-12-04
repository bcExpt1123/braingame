export const BALL_COUNTS = [6, 8, 10, 12, 14] as const;
export type BallCount = (typeof BALL_COUNTS)[number];

export const MIN_TARGETS = 2;
export const MAX_TARGETS = 6;

export const SPEEDS = [
  { id: 'slow', label: 'Slow', perSec: 0.18 },
  { id: 'normal', label: 'Normal', perSec: 0.28 },
  { id: 'fast', label: 'Fast', perSec: 0.4 },
] as const;
export type Speed = (typeof SPEEDS)[number]['id'];

/** How long the balls move, seconds. */
export const MOVE_TIMES = [5, 8, 12] as const;
export type MoveTime = (typeof MOVE_TIMES)[number];

/** Rounds in a game. */
export const ROUNDS = 8;
/** Targets light up for this long before the balls move. */
export const SHOW_MS = 2000;
/** The answer stays up this long before the next round. */
export const REVEAL_MS = 1600;

export interface BallTrackSettings {
  balls: BallCount;
  /** Targets in the first round; with adaptive on, later rounds move up and down from here. */
  targets: number;
  speed: Speed;
  moveSec: MoveTime;
  adaptive: boolean;
}

export const DEFAULT_SETTINGS: BallTrackSettings = {
  balls: 10,
  targets: 3,
  speed: 'normal',
  moveSec: 8,
  adaptive: true,
};

/** At least two balls are never targets, so there is always something to tell apart. */
export function maxTargetsFor(balls: number): number {
  return Math.max(MIN_TARGETS, Math.min(MAX_TARGETS, balls - 2));
}

export function speedPerSec(id: Speed): number {
  return SPEEDS.find((s) => s.id === id)?.perSec ?? SPEEDS[1].perSec;
}

export function normalizeSettings(raw: unknown): BallTrackSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof BallTrackSettings, unknown>>;
  const balls = Number(r.balls);
  const b = (BALL_COUNTS as readonly number[]).includes(balls) ? (balls as BallCount) : DEFAULT_SETTINGS.balls;
  const t = Number(r.targets);
  const move = Number(r.moveSec);
  return {
    balls: b,
    targets: Number.isFinite(t) ? Math.min(maxTargetsFor(b), Math.max(MIN_TARGETS, Math.round(t))) : Math.min(DEFAULT_SETTINGS.targets, maxTargetsFor(b)),
    speed: SPEEDS.some((s) => s.id === r.speed) ? (r.speed as Speed) : DEFAULT_SETTINGS.speed,
    moveSec: (MOVE_TIMES as readonly number[]).includes(move) ? (move as MoveTime) : DEFAULT_SETTINGS.moveSec,
    adaptive: typeof r.adaptive === 'boolean' ? r.adaptive : DEFAULT_SETTINGS.adaptive,
  };
}

export function describeSettings(s: BallTrackSettings): string {
  return `${s.targets} of ${s.balls} · ${s.speed} · ${s.moveSec} s${s.adaptive ? ' · adaptive' : ''}`;
}
