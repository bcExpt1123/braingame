import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Flash } from './Board';
import { createGame, deltaText, summarize, tap, WRONG_PENALTY_MS, type ShadeSpotState } from './engine';
import type { ShadeSpotSettings } from './settings';
import './shadespot.css';

export function ShadeSpotGame({ settings, status, log, setStats, finish }: GameProps<ShadeSpotSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [flash, setFlash] = useState<Flash | null>(null);
  const durationMs = settings.durationSec * 1000;
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const stateRef = useRef<ShadeSpotState>(state);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  /** Round start and when the current grid appeared (pausable clock). */
  const startedAt = useRef<number | null>(null);
  const shownAt = useRef<number | null>(null);
  const over = useRef(false);

  const logGrid = useCallback(
    (s: ShadeSpotState) => {
      // The odd tile's position is left out: the log is on screen while you search.
      log('grid_shown', { n: s.found.length + 1, type: s.grid.type, delta: s.grid.delta, grid: s.grid.n });
    },
    [log],
  );

  useEffect(() => {
    if (status === 'running' && startedAt.current == null) {
      startedAt.current = now();
      shownAt.current = startedAt.current;
      log('round_started', { types: stateRef.current.types.join(', '), durationSec: settings.durationSec, lightnessOnly: settings.lightnessOnly });
      logGrid(stateRef.current);
    }
  }, [status, now, log, logGrid, settings.durationSec, settings.lightnessOnly]);

  const endRound = useCallback(() => {
    if (over.current) return;
    over.current = true;
    const s = summarize(stateRef.current);
    const finest = (t: 'hue' | 'lightness' | 'saturation') => {
      const v = s.byType[t];
      return v?.finest != null ? deltaText(v.finest) : '—';
    };
    log('time_up', {
      found: s.found,
      wrongTaps: s.wrongTaps,
      hardest: s.hardest,
      ...Object.fromEntries(Object.entries(s.byType).map(([t, v]) => [t, { found: v!.found, wrongTaps: v!.wrongTaps, finest: v!.finest, final: v!.final }])),
    });
    finish({
      result: 'won',
      stats: {
        found: s.found,
        firstTap: s.firstTap,
        wrongTaps: s.wrongTaps,
        points: s.points,
        medianRtMs: s.found ? s.medianRtMs : '—',
        finestHue: finest('hue'),
        finestLightness: finest('lightness'),
        finestSaturation: finest('saturation'),
        hardest: s.hardest ?? '—',
      },
    });
  }, [finish, log]);

  // Countdown: reads the pausable clock, so pausing freezes the time left. Wrong taps take time off.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (startedAt.current == null) return;
      const left = Math.max(0, durationMs - (now() - startedAt.current) - stateRef.current.wrong.length * WRONG_PENALTY_MS);
      setRemainingMs(left);
      if (left <= 0) endRound();
    };
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [status, now, durationMs, endRound]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'found', label: 'Found', value: s.found },
      { key: 'wrongTaps', label: 'Wrong taps', value: s.wrongTaps },
      { key: 'delta', label: 'Difference', value: deltaText(state.grid.delta) },
      { key: 'points', label: 'Points', value: s.points },
    ]);
  }, [state, setStats]);

  const onPick = useCallback(
    (index: number) => {
      if (statusRef.current !== 'running' || shownAt.current == null || over.current) return;
      const t = now();
      const prev = stateRef.current;
      const g = prev.grid;
      const r = tap(prev, index, t - shownAt.current);
      if (r.outcome === 'ignored') return;
      stateRef.current = r.state;
      setState(r.state);
      const row = Math.floor(index / g.n) + 1;
      const col = (index % g.n) + 1;
      if (r.outcome === 'wrong') {
        setFlash({ kind: 'miss', index, key: performance.now() });
        log('wrong', { n: prev.found.length + 1, type: g.type, delta: g.delta, row, col });
        return;
      }
      const rec = r.record!;
      setFlash({ kind: 'hit', index, key: performance.now() });
      log('found', { n: r.state.found.length, type: rec.type, delta: rec.delta, grid: rec.n, row, col, rtMs: rec.rtMs, wrongTaps: rec.wrongTaps, points: rec.points, nextDelta: r.state.delta[rec.type] });
      shownAt.current = t;
      logGrid(r.state);
    },
    [log, logGrid, now],
  );

  return (
    <Board
      state={state}
      timeLeft={remainingMs / durationMs}
      remainingMs={remainingMs}
      started={status !== 'idle'}
      won={status === 'finished'}
      flash={flash}
      onPick={onPick}
    />
  );
}
