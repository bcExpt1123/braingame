import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board } from './Board';
import { advance, createGame, finishDrive, isOver, nearestLiveSign, summarize, tapSign, type DriveEvent, type DriveState } from './engine';
import { prefersReducedMotion } from './motion';
import type { DriveSpotSettings } from './settings';
import './drivespot.css';

/** A frame gap longer than this (a stalled tab) is cut short so the road doesn't jump. */
const MAX_FRAME_MS = 100;

const STEER_KEYS: Record<string, -1 | 1> = { ArrowLeft: -1, ArrowRight: 1, a: -1, A: -1, d: 1, D: 1 };

export function DriveSpotGame({ settings, status, log, setStats, finish }: GameProps<DriveSpotSettings>) {
  const [state, setState] = useState<DriveState>(() => createGame(settings));
  const stateRef = useRef<DriveState>(state);
  /** Steering held down: keys by name, on-screen buttons as 'btn-left' / 'btn-right'. */
  const held = useRef(new Map<string, -1 | 1>());
  const [steer, setSteer] = useState(0);
  const now = usePausableClock(status);
  const lastT = useRef<number | null>(null);
  const over = useRef(false);
  const capped = useRef(prefersReducedMotion());
  const statusRef = useRef(status);
  statusRef.current = status;
  const durationMs = settings.lengthSec * 1000;

  const commit = (next: DriveState) => {
    stateRef.current = next;
    setState(next);
  };

  const logEvents = useCallback(
    (events: DriveEvent[]) => {
      for (const ev of events) {
        if (ev.type === 'sign') {
          if (ev.result === 'ignored') continue; // leaving other signs alone is the norm: not worth a log line each
          log('sign', { result: ev.result, shape: ev.sign.look.shape, color: ev.sign.look.color, side: ev.sign.side, afterMs: ev.afterMs });
        } else if (ev.type === 'back_on_road') {
          log('off_road', { offMs: ev.offMs });
        }
      }
    },
    [log],
  );

  const end = useCallback(() => {
    if (over.current) return;
    over.current = true;
    const r = finishDrive(stateRef.current);
    commit(r.state);
    logEvents(r.events);
    const s = summarize(r.state);
    finish({
      result: 'won',
      stats: {
        caught: s.caught,
        targets: s.targets,
        missed: s.missed,
        wrong: s.wrong,
        catchRate: s.catchRate,
        onRoadPct: s.onRoadPct,
        exits: s.exits,
        medianCatchMs: s.caught ? s.medianCatchMs : '—',
        speedCapped: capped.current ? 'yes' : 'no',
      },
    });
  }, [finish, logEvents]);

  useEffect(() => {
    if (status === 'running' && lastT.current == null) {
      lastT.current = now();
      const t = stateRef.current.target;
      log('drive_started', {
        lengthSec: settings.lengthSec,
        speed: settings.speed,
        frequency: settings.frequency,
        target: { shape: t.shape, color: t.color },
        capped: capped.current,
      });
    }
  }, [status, now, log, settings.lengthSec, settings.speed, settings.frequency]);

  const steerNow = () => {
    let sum = 0;
    for (const v of held.current.values()) sum += v;
    return Math.sign(sum);
  };

  // The road scrolls every frame on the pausable clock, so Pause freezes it.
  useEffect(() => {
    if (status !== 'running') return;
    let frame = 0;
    const loop = () => {
      if (over.current || lastT.current == null) return;
      const t = now();
      const dt = Math.min(MAX_FRAME_MS, Math.max(0, t - lastT.current));
      lastT.current = t;
      const r = advance(stateRef.current, dt, steerNow(), settings, { capped: capped.current });
      commit(r.state);
      logEvents(r.events);
      if (isOver(r.state, settings)) {
        end();
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, now, settings, end, logEvents]);

  const onTap = useCallback(
    (id: number) => {
      if (statusRef.current !== 'running' || over.current) return;
      const r = tapSign(stateRef.current, id);
      if (!r.event) return;
      commit(r.state);
      logEvents([r.event]);
    },
    [logEvents],
  );

  const setHeld = useCallback((key: string, dir: -1 | 1 | 0) => {
    if (dir) held.current.set(key, dir);
    else held.current.delete(key);
    setSteer(steerNow());
  }, []);

  // Keys: ← → or A D to steer (held), Space taps the nearest sign.
  useEffect(() => {
    if (status !== 'running') return;
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      if (e.key in STEER_KEYS) {
        e.preventDefault();
        if (!e.repeat) setHeld(e.key.toLowerCase(), STEER_KEYS[e.key]);
      } else if (e.key === ' ') {
        e.preventDefault();
        if (e.repeat) return;
        const sg = nearestLiveSign(stateRef.current);
        if (sg) onTap(sg.id);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key in STEER_KEYS) setHeld(e.key.toLowerCase(), 0);
    };
    const clear = () => {
      held.current.clear();
      setSteer(0);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
      clear();
    };
  }, [status, onTap, setHeld]);

  const s = summarize(state);
  const secondsLeft = status === 'finished' ? 0 : Math.max(0, Math.ceil((durationMs - state.playedMs) / 1000));
  useEffect(() => {
    setStats([
      { key: 'timeLeft', label: 'Left', value: `${secondsLeft} s` },
      { key: 'caught', label: 'Caught', value: s.targets ? `${s.caught}/${s.targets}` : `${s.caught}` },
      { key: 'road', label: 'On road', value: state.playedMs ? `${s.onRoadPct}%` : '—' },
      { key: 'wrong', label: 'Wrong', value: s.wrong },
    ]);
  }, [secondsLeft, s.caught, s.targets, s.onRoadPct, s.wrong, state.playedMs, setStats]);

  return (
    <Board
      state={state}
      steer={steer}
      started={status !== 'idle'}
      paused={status === 'paused'}
      won={status === 'finished'}
      progress={Math.min(1, state.playedMs / durationMs)}
      capped={capped.current}
      onTap={onTap}
      onSteer={(dir, on) => setHeld(dir < 0 ? 'btn-left' : 'btn-right', on ? dir : 0)}
    />
  );
}
