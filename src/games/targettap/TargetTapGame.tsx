import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Pop } from './Board';
import { createGame, start, summarize, tap, tick, TOUCH_SLOP, type TargetTapState } from './engine';
import { type TargetTapSettings } from './settings';
import './targettap.css';

/** Most tap effects kept on screen at once. */
const MAX_POPS = 8;

export function TargetTapGame({ settings, status, log, setStats, finish }: GameProps<TargetTapSettings>) {
  const [state, setState] = useState<TargetTapState>(createGame);
  /** Game-clock time of the last frame drawn, for the shrinking radii. */
  const [frameT, setFrameT] = useState(0);
  const [pops, setPops] = useState<Pop[]>([]);
  const stateRef = useRef<TargetTapState>(state);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const startedAt = useRef<number | null>(null);
  const over = useRef(false);
  const durationMs = settings.durationSec * 1000;

  const commit = (next: TargetTapState) => {
    stateRef.current = next;
    setState(next);
  };

  const end = useCallback(() => {
    if (over.current) return;
    over.current = true;
    const s = summarize(stateRef.current);
    commit({ ...stateRef.current, targets: [] });
    finish({
      result: 'won',
      stats: {
        hits: s.hits,
        hitsPerSec: Math.round((s.hits / settings.durationSec) * 100) / 100,
        accuracy: s.accuracy,
        avgHitMs: s.hits ? s.avgHitMs : '—',
        centerPct: s.hits ? s.centerPct : '—',
        peakLevel: s.peakLevel,
        decoyHits: s.decoyHits,
        emptyTaps: s.emptyTaps,
        expired: s.expired,
      },
    });
  }, [finish, settings.durationSec]);

  useEffect(() => {
    if (status === 'running' && startedAt.current == null) {
      const t = now();
      startedAt.current = t;
      setFrameT(t);
      commit(start(stateRef.current, t));
      log('round_started', { durationSec: settings.durationSec, size: settings.size, decoys: settings.decoys });
    }
  }, [status, now, log, settings.durationSec, settings.size, settings.decoys]);

  // Spawning, shrinking and expiring run every frame on the pausable clock, so Pause freezes them.
  useEffect(() => {
    if (status !== 'running') return;
    let frame = 0;
    const loop = () => {
      if (over.current || startedAt.current == null) return;
      const t = now();
      if (t - startedAt.current >= durationMs) {
        end();
        return;
      }
      const r = tick(stateRef.current, t, settings);
      if (r.state !== stateRef.current) commit(r.state);
      for (const x of r.expired) if (!x.decoy) log('expired', { target: x.id });
      if (r.levelChange != null) log('level', { level: r.levelChange, up: false });
      setFrameT(t);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, now, durationMs, settings, end, log]);

  const onTap = useCallback(
    (x: number, y: number, pointerType: string) => {
      if (statusRef.current !== 'running' || over.current || startedAt.current == null) return;
      const t = now();
      const prev = stateRef.current;
      const r = tap(prev, x, y, t, pointerType === 'touch' ? TOUCH_SLOP : 0);
      commit(r.state);
      const o = r.outcome;
      setPops((ps) => [...ps.slice(-(MAX_POPS - 1)), { x, y, kind: o.kind, key: performance.now() }]);
      if (o.kind === 'hit') {
        const h = o.record;
        log('hit', { n: r.state.hits.length, rtMs: h.rtMs, distance: h.distance, width: h.width, center: Math.round(h.closeness * 100), level: h.level });
        if (o.levelChange != null) log('level', { level: o.levelChange, up: true });
      } else if (o.kind === 'decoy') {
        log('decoy', { target: o.target.id });
      } else {
        log('empty_tap', {});
      }
    },
    [log, now],
  );

  const secondsLeft = status === 'finished' ? 0 : startedAt.current == null ? settings.durationSec : Math.max(0, Math.ceil((durationMs - (frameT - startedAt.current)) / 1000));
  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'timeLeft', label: 'Left', value: `${secondsLeft} s` },
      { key: 'hits', label: 'Hits', value: s.hits },
      { key: 'level', label: 'Level', value: state.level },
      { key: 'accuracy', label: 'Accuracy', value: s.hits + s.decoyHits + s.emptyTaps ? `${s.accuracy}%` : '—' },
    ]);
  }, [state, secondsLeft, setStats]);

  return (
    <Board
      state={state}
      t={frameT}
      started={status !== 'idle'}
      paused={status === 'paused'}
      won={status === 'finished'}
      progress={startedAt.current == null ? 0 : Math.min(1, (frameT - startedAt.current) / durationMs)}
      durationSec={settings.durationSec}
      pops={pops}
      onTap={onTap}
    />
  );
}
