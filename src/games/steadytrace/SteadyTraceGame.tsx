import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board } from './Board';
import { advance, createGame, distanceRatio, dotSpeed, finishRound, isOver, LEAD_MS, moveDot, STREAK_BLOCK_MS, summarize, type SteadyTraceState, type TraceEvent } from './engine';
import { prefersReducedMotion } from './motion';
import { ARENA_H, ARENA_W, type SteadyTraceSettings } from './settings';
import './steadytrace.css';

type Point = { x: number; y: number };

/** A frame gap longer than this (a stalled tab) is cut short so the ring doesn't jump. */
const MAX_FRAME_MS = 100;

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export function SteadyTraceGame({ settings, status, log, setStats, finish }: GameProps<SteadyTraceSettings>) {
  const [state, setState] = useState<SteadyTraceState>(() => createGame(settings));
  const [cursor, setCursor] = useState<Point | null>(null);
  const stateRef = useRef<SteadyTraceState>(state);
  /** The pointer, or the arrow-key dot, in arena units; null when it is off the board. */
  const cursorRef = useRef<Point | null>(null);
  const dotRef = useRef<Point>({ x: ARENA_W / 2, y: ARENA_H / 2 });
  const held = useRef(new Set<string>());
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const lastT = useRef<number | null>(null);
  const over = useRef(false);
  const capped = useRef(prefersReducedMotion());
  const keys = settings.control === 'keys';
  const durationMs = settings.durationSec * 1000;

  const commit = (next: SteadyTraceState) => {
    stateRef.current = next;
    setState(next);
  };

  const logEvents = useCallback(
    (events: TraceEvent[]) => {
      for (const ev of events) {
        if (ev.type === 'stage') log('stage', { stage: ev.stage + 1 });
        else if (ev.ms >= 3000) log('streak', { sec: Math.round(ev.ms / 100) / 10, blocks: Math.floor(ev.ms / STREAK_BLOCK_MS) });
      }
    },
    [log],
  );

  const end = useCallback(() => {
    if (over.current) return;
    over.current = true;
    const r = finishRound(stateRef.current);
    commit(r.state);
    logEvents(r.events);
    const s = summarize(r.state);
    finish({
      result: 'won',
      stats: {
        onTargetSec: s.onTargetSec,
        onTargetPct: s.onTargetPct,
        longestStreakSec: s.longestStreakSec,
        streakBlocks: s.streakBlocks,
        avgDistancePct: s.avgDistancePct,
        stage: s.stage,
        speedCapped: capped.current ? 'yes' : 'no',
      },
    });
  }, [finish, logEvents]);

  useEffect(() => {
    if (status === 'running' && lastT.current == null) {
      lastT.current = now();
      log('round_started', { durationSec: settings.durationSec, size: settings.size, speed: settings.speed, control: settings.control, capped: capped.current });
    }
  }, [status, now, log, settings.durationSec, settings.size, settings.speed, settings.control]);

  // The ring moves every frame on the pausable clock, so Pause freezes it.
  useEffect(() => {
    if (status !== 'running') return;
    let frame = 0;
    const loop = () => {
      if (over.current || lastT.current == null) return;
      const t = now();
      const dt = Math.min(MAX_FRAME_MS, Math.max(0, t - lastT.current));
      lastT.current = t;
      if (keys) {
        let dx = 0;
        let dy = 0;
        for (const k of held.current) {
          dx += ARROWS[k][0];
          dy += ARROWS[k][1];
        }
        dotRef.current = moveDot(dotRef.current, Math.sign(dx), Math.sign(dy), dt, dotSpeed(settings));
        cursorRef.current = dotRef.current;
        setCursor(dotRef.current);
      }
      const r = advance(stateRef.current, dt, cursorRef.current, settings, { capped: capped.current });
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
  }, [status, now, keys, settings, end, logEvents]);

  // Arrow-key mode: hold arrows to steer (diagonals by holding two).
  useEffect(() => {
    if (!keys || status !== 'running') return;
    const down = (e: KeyboardEvent) => {
      if (!(e.key in ARROWS) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      e.preventDefault();
      held.current.add(e.key);
    };
    const up = (e: KeyboardEvent) => {
      if (e.key in ARROWS) held.current.delete(e.key);
    };
    const clear = () => held.current.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
      clear();
    };
  }, [keys, status]);

  const onPointer = useCallback(
    (p: Point | null) => {
      if (keys) return;
      cursorRef.current = p;
      if (statusRef.current === 'running') setCursor(p);
    },
    [keys],
  );

  const s = summarize(state);
  const secondsLeft = status === 'finished' ? 0 : Math.max(0, Math.ceil((durationMs - state.playedMs) / 1000));
  useEffect(() => {
    setStats([
      { key: 'timeLeft', label: 'Left', value: `${secondsLeft} s` },
      { key: 'onTarget', label: 'On target', value: state.playedMs ? `${s.onTargetPct}%` : '—' },
      { key: 'streak', label: 'Streak', value: `${(state.streakMs / 1000).toFixed(1)} s` },
      { key: 'stage', label: 'Stage', value: s.stage },
    ]);
  }, [secondsLeft, s.onTargetPct, s.stage, state.playedMs, state.streakMs, setStats]);

  const shown = keys ? dotRef.current : cursor;
  return (
    <Board
      state={state}
      cursor={shown}
      keys={keys}
      inside={shown != null && state.playedMs > 0 && distanceRatio(state, shown) <= 1}
      lead={status === 'running' && state.elapsedMs < LEAD_MS}
      leadLeftSec={Math.max(1, Math.ceil((LEAD_MS - state.elapsedMs) / 1000))}
      started={status !== 'idle'}
      paused={status === 'paused'}
      won={status === 'finished'}
      progress={Math.min(1, state.playedMs / durationMs)}
      capped={capped.current}
      onPointer={onPointer}
    />
  );
}
