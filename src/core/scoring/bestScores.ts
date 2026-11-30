import type { SessionLog } from '../logging/types';

export interface ScoredSession {
  session: SessionLog;
  score: number;
}

/** Finished sessions with a score, best first. */
export function bestScores(sessions: readonly SessionLog[], gameId: string, limit = 10): ScoredSession[] {
  return sessions
    .filter((s) => s.gameId === gameId && s.status === 'finished' && typeof s.summary?.score === 'number')
    .map((s) => ({ session: s, score: s.summary!.score as number }))
    .sort((a, b) => b.score - a.score || a.session.startedAt - b.session.startedAt)
    .slice(0, limit);
}
