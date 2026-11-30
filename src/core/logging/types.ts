export type SessionStatus = 'running' | 'finished' | 'stopped' | 'abandoned';

export interface LogEvent {
  /** Wall-clock time (epoch ms). */
  t: number;
  /** Game time when the event happened (excludes paused time). */
  elapsedMs: number;
  type: string;
  data?: Record<string, unknown>;
}

export interface SessionSummary {
  durationMs: number;
  result?: 'won' | 'lost';
  [stat: string]: unknown;
}

export interface SessionLog {
  id: string;
  gameId: string;
  startedAt: number;
  endedAt?: number;
  status: SessionStatus;
  settings: unknown;
  summary?: SessionSummary;
  events: LogEvent[];
  /** True when older events were dropped because the session hit the event cap. */
  truncated?: boolean;
}
