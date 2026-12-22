import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board } from './Board';
import { advance, createGame, hold, isOver, summarize, type CollisionEvent, type CollisionState } from './engine';
import type { CollisionSettings } from './settings';
import './collision.css';

/** A frame gap longer than this (a stalled tab) is cut short so walkers don't jump. */
const MAX_FRAME_MS = 100;

export function CollisionGame({ settings, status, log, setStats, finish }: GameProps<CollisionSettings>) {
  const [state, setState] = useState<CollisionState>(createGame);
  const stateRef = useRef(state);
  const now = usePausableClock(status);
  const lastT = useRef<number | null>(null);
  const over = useRef(false);
  const statusRef = useRef(status);
  statusRef.current = status;

  const commit = (next: CollisionState) => {
    stateRef.current = next;
    setState(next);
  };

  const logEvents = useCallback(
    (events: CollisionEvent[]) => {
      for (const ev of events) {
        if (ev.type === 'collision') log('collision', { a: ev.a + 1, b: ev.b + 1, atSec: Math.round(ev.atMs / 100) / 10 });
        else if (ev.type === 'exit') log('exit', { walker: ev.id + 1, atSec: Math.round(ev.atMs / 100) / 10 });
      }
    },
    [log],
  );

  const end = useCallback(() => {
    if (over.current) return;
    over.current = true;
    const s = summarize(stateRef.current);
    log('round_done', { exits: s.exits, collisions: s.collisions, holds: s.holds });
    finish({ result: 'won', stats: { exits: s.exits, collisions: s.collisions, holds: s.holds, safeRate: `${s.safeRate}%`, timeLeft: '0 s' } });
  }, [finish, log]);

  useEffect(() => {
    if (status === 'running' && lastT.current == null) {
      lastT.current = now();
      log('round_started', { start: settings.start, speed: settings.speed, lengthSec: settings.lengthSec });
    }
  }, [status, now, log, settings]);

  const catchUp = useCallback(() => {
    if (lastT.current == null || over.current) return;
    const t = now();
    const dt = Math.min(MAX_FRAME_MS, Math.max(0, t - lastT.current));
    lastT.current = t;
    const r = advance(stateRef.current, dt, settings);
    commit(r.state);
    logEvents(r.events);
    if (isOver(r.state, settings)) end();
  }, [now, settings, logEvents, end]);

  useEffect(() => {
    if (status !== 'running') return;
    let frame = 0;
    const loop = () => {
      catchUp();
      if (!over.current) frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, catchUp]);

  const onHold = useCallback(
    (id: number) => {
      if (statusRef.current !== 'running' || over.current) return;
      catchUp();
      commit(hold(stateRef.current, id));
    },
    [catchUp],
  );

  const secondsLeft = Math.max(0, Math.ceil((settings.lengthSec * 1000 - state.playedMs) / 1000));
  useEffect(() => {
    setStats([
      { key: 'timeLeft', label: 'Left', value: `${secondsLeft} s` },
      { key: 'exits', label: 'Out safely', value: state.exits },
      { key: 'collisions', label: 'Bumps', value: state.collisions },
      { key: 'walkers', label: 'On board', value: state.walkers.length },
    ]);
  }, [secondsLeft, state.exits, state.collisions, state.walkers.length, setStats]);

  return (
    <Board
      state={state}
      started={status !== 'idle'}
      won={status === 'finished'}
      progress={Math.min(1, state.playedMs / (settings.lengthSec * 1000))}
      secondsLeft={secondsLeft}
      onHold={onHold}
    />
  );
}
