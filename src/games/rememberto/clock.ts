/*
 * A pure pausable clock: game time is wall time minus every pause. Kept apart from React so the
 * pause handling can be tested directly; the board feeds it performance.now().
 */
export interface Clock {
  /** Wall time the run started. */
  startedAt: number;
  /** Total wall time spent paused so far, finished pauses only. */
  pausedMs: number;
  /** Wall time the current pause began, or null while running. */
  pausedAt: number | null;
}

export const startClock = (wall: number): Clock => ({ startedAt: wall, pausedMs: 0, pausedAt: null });

export const pauseClock = (c: Clock, wall: number): Clock => (c.pausedAt === null ? { ...c, pausedAt: wall } : c);

export const resumeClock = (c: Clock, wall: number): Clock => (c.pausedAt === null ? c : { ...c, pausedMs: c.pausedMs + (wall - c.pausedAt), pausedAt: null });

/** Game time in ms: frozen while paused. */
export const readClock = (c: Clock, wall: number): number => Math.max(0, (c.pausedAt ?? wall) - c.startedAt - c.pausedMs);

/** m:ss, as the in-game clock shows it. */
export function formatClock(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
