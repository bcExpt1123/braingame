import { useCallback, useEffect, useRef, useState } from 'react';
import { appendEvent, createSession, endSession } from '../logging/logStore';
import type { SessionSummary } from '../logging/types';
import type { FinishResult, GameOutcome, GameStatus, Stat } from '../games/types';
import { addScore } from '../scoring/scoreHistory';
import type { ScoreBreakdown } from '../scoring/types';
import { Stopwatch } from './stopwatch';

/**
 * Owns the shared lifecycle of any game:
 * idle → running ⇄ paused → finished | stopped, plus the timer and the session log.
 */
export interface FinishedInfo extends FinishResult {
  durationMs: number;
  score: ScoreBreakdown;
}

export function useGameSession(
  gameId: string,
  settings: unknown,
  scoreFn: (outcome: GameOutcome) => ScoreBreakdown,
) {
  const [status, setStatus] = useState<GameStatus>('idle');
  const [boardKey, setBoardKey] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [stats, setStatsState] = useState<Stat[]>([]);
  const [result, setResult] = useState<FinishedInfo | null>(null);

  const stopwatch = useRef(new Stopwatch()).current;
  const statusRef = useRef<GameStatus>('idle');
  const sessionRef = useRef<string | null>(null);
  const statsRef = useRef<Stat[]>([]);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const scoreRef = useRef(scoreFn);
  scoreRef.current = scoreFn;

  const changeStatus = useCallback((next: GameStatus) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const log = useCallback(
    (type: string, data?: Record<string, unknown>) => {
      const id = sessionRef.current;
      if (!id) return;
      appendEvent(id, { t: Date.now(), elapsedMs: Math.round(stopwatch.elapsed()), type, data });
    },
    [stopwatch],
  );

  const setStats = useCallback((next: Stat[]) => {
    statsRef.current = next;
    setStatsState(next);
  }, []);

  const buildSummary = useCallback(
    (fin?: FinishResult): SessionSummary => ({
      durationMs: Math.round(stopwatch.elapsed()),
      ...Object.fromEntries(statsRef.current.map((s) => [s.key, s.value])),
      ...(fin?.stats ?? {}),
      ...(fin?.result ? { result: fin.result } : {}),
    }),
    [stopwatch],
  );

  const isActive = () => statusRef.current === 'running' || statusRef.current === 'paused';

  /** Ends the open session (if any) with the given status. */
  const closeSession = useCallback(
    (endStatus: 'stopped' | 'abandoned', eventType: string) => {
      const id = sessionRef.current;
      if (!id || !isActive()) return;
      stopwatch.pause();
      log(eventType);
      endSession(id, endStatus, buildSummary());
      sessionRef.current = null;
    },
    [buildSummary, log, stopwatch],
  );

  const start = useCallback(() => {
    closeSession('stopped', 'stop');
    stopwatch.start();
    const id = createSession(gameId, settingsRef.current);
    sessionRef.current = id;
    setSessionId(id);
    log('session_start', { settings: settingsRef.current });
    setStats([]);
    setResult(null);
    setBoardKey((k) => k + 1);
    changeStatus('running');
  }, [changeStatus, closeSession, gameId, log, setStats, stopwatch]);

  const pause = useCallback(
    (auto = false) => {
      if (statusRef.current !== 'running') return;
      stopwatch.pause();
      log('pause', auto ? { auto: true } : undefined);
      changeStatus('paused');
    },
    [changeStatus, log, stopwatch],
  );

  const resume = useCallback(() => {
    if (statusRef.current !== 'paused') return;
    log('resume');
    stopwatch.resume();
    changeStatus('running');
  }, [changeStatus, log, stopwatch]);

  const stop = useCallback(() => {
    if (!isActive()) return;
    closeSession('stopped', 'stop');
    setBoardKey((k) => k + 1);
    changeStatus('stopped');
  }, [changeStatus, closeSession]);

  const finish = useCallback(
    (fin: FinishResult) => {
      const id = sessionRef.current;
      if (!id || statusRef.current !== 'running') return;
      stopwatch.pause();
      const durationMs = Math.round(stopwatch.elapsed());
      const outcome: GameOutcome = { result: fin.result, durationMs, stats: fin.stats ?? {} };
      const score = scoreRef.current(outcome);
      const summary = { ...buildSummary(fin), score: score.total, scoreBreakdown: score };
      log('finish', { result: fin.result, durationMs, score: score.total, stats: fin.stats });
      endSession(id, 'finished', summary);
      addScore({
        id,
        gameId,
        at: Date.now(),
        score: score.total,
        durationMs,
        ...(fin.result ? { result: fin.result } : {}),
        settings: settingsRef.current,
      });
      sessionRef.current = null;
      setResult({ ...fin, durationMs, score });
      changeStatus('finished');
    },
    [buildSummary, changeStatus, gameId, log, stopwatch],
  );

  /** Rebuild the preview board (e.g. after a settings change while idle). */
  const resetBoard = useCallback(() => {
    if (isActive()) return;
    setStats([]);
    setResult(null);
    setBoardKey((k) => k + 1);
    changeStatus('idle');
  }, [changeStatus, setStats]);

  // Auto-pause when the tab is hidden.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') pause(true);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [pause]);

  // Leaving the page mid-game closes the session as abandoned.
  useEffect(() => () => closeSession('abandoned', 'leave'), [closeSession]);

  return {
    status,
    boardKey,
    sessionId,
    stats,
    result,
    getElapsed: () => stopwatch.elapsed(),
    log,
    setStats,
    start,
    pause: () => pause(false),
    resume,
    stop,
    finish,
    resetBoard,
  };
}
