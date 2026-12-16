export const BALL_COUNTS = [3, 4, 5, 6, 7, 8] as const;
export type BallCount = (typeof BALL_COUNTS)[number];

/** How long the balls are juggled, seconds. */
export const JUGGLE_TIMES = [3, 6, 10] as const;
export type JuggleTime = (typeof JUGGLE_TIMES)[number];

export const ORDERS = [
  { id: 'forward', label: 'Forward', hint: 'Type the numbers in the order they were shown, left to right' },
  { id: 'reverse', label: 'Reverse', hint: 'Type the numbers backwards, right to left' },
] as const;
export type RecallOrder = (typeof ORDERS)[number]['id'];

/** Rounds in a game. */
export const ROUNDS = 8;
/** The answer stays up this long before the next round. */
export const REVEAL_MS = 2000;

/** How long the numbers are shown before the juggling starts: 1 s + 0.6 s per ball. */
export function studyMs(balls: number): number {
  return 1000 + 600 * balls;
}

export interface JuggleSettings {
  balls: BallCount;
  juggleSec: JuggleTime;
  order: RecallOrder;
}

export const DEFAULT_SETTINGS: JuggleSettings = {
  balls: 5,
  juggleSec: 6,
  order: 'forward',
};

export function normalizeSettings(raw: unknown): JuggleSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof JuggleSettings, unknown>>;
  const balls = Number(r.balls);
  const sec = Number(r.juggleSec);
  return {
    balls: (BALL_COUNTS as readonly number[]).includes(balls) ? (balls as BallCount) : DEFAULT_SETTINGS.balls,
    juggleSec: (JUGGLE_TIMES as readonly number[]).includes(sec) ? (sec as JuggleTime) : DEFAULT_SETTINGS.juggleSec,
    order: ORDERS.some((o) => o.id === r.order) ? (r.order as RecallOrder) : DEFAULT_SETTINGS.order,
  };
}

export function describeSettings(s: JuggleSettings): string {
  return `${s.balls} balls · ${s.juggleSec} s · ${s.order}`;
}
