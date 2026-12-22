import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board } from './Board';
import { advance, createGame, isOver, summarize, switchLane, type RunEvent, type RunState } from './engine';
import { prefersReducedMotion } from './motion';
import type { LaneDodgerSettings } from './settings';
import './lanedodger.css';

/** A frame gap longer than this (a stalled tab) is cut short so the track doesn't jump. */
const MAX_FRAME_MS = 100;

const KEYS: Record<string, -1 | 1> = { ArrowLeft: -1, ArrowRight: 1, a: -1, A: -1, d: 1, D: 1 };

export function LaneDodgerGame({ settings, status, log, setStats, finish }: GameProps<LaneDodgerSettings>) {
  const [state, setState] = useState<RunState>(() => createGame(settings));
  const stateRef = useRef<RunState>(state);
  const now = usePausableClock(status);
  const lastT = useRef<number | null>(null);
  const over = useRef(false);
  const capped = useRef(prefersReducedMotion());
  const statusRef = useRef(status);
  statusRef.current = status;

  const commit = (next: RunState) => {
    stateRef.current = next;
    setState(next);
  };

  const logEvents = useCallback(
    (events: RunEvent[]) => {
      for (const ev of events) {
        if (ev.type === 'hit') log('hit', { lane: ev.lane + 1, meters: ev.meters, atMs: ev.atMs });
        else log('near_miss', { spareMs: ev.spareMs, meters: ev.meters });
      }
    },
    [log],
  );

  const end = useCallback(() => {
    if (over.current) return;
    over.current = true;
    const s = summarize(stateRef.current);
    log('run_done', { meters: s.meters, hits: s.hits, nearMisses: s.nearMisses });
    finish({
      result: 'won',
      stats: {
        // The live value is a frame old by now: the summary should not say "1 s".
        timeLeft: '0 s',
        meters: s.meters,
        hits: s.hits,
        nearMisses: s.nearMisses,
        rows: s.rows,
        dodgeRate: s.dodgeRate,
        bestClean: s.bestClean,
        switches: s.switches,
        medianSpareMs: s.nearMisses ? s.medianSpareMs : '—',
        speedCapped: capped.current ? 'yes' : 'no',
      },
    });
  }, [finish, log]);

  useEffect(() => {
    if (status === 'running' && lastT.current == null) {
      lastT.current = now();
      log('run_started', { lanes: settings.lanes, lengthSec: settings.lengthSec, startSpeed: settings.startSpeed, capped: capped.current });
    }
  }, [status, now, log, settings.lanes, settings.lengthSec, settings.startSpeed]);

  /** Moves the track up to the present moment, so a key press is judged where things really are. */
  const catchUp = useCallback(() => {
    if (lastT.current == null || over.current) return;
    const t = now();
    const dt = Math.min(MAX_FRAME_MS, Math.max(0, t - lastT.current));
    lastT.current = t;
    const r = advance(stateRef.current, dt, settings, { capped: capped.current });
    commit(r.state);
    logEvents(r.events);
    if (isOver(r.state, settings)) end();
  }, [now, settings, logEvents, end]);

  // The track moves every frame on the pausable clock, so Pause freezes it.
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

  const onSwitch = useCallback(
    (dir: -1 | 1) => {
      if (statusRef.current !== 'running' || over.current) return;
      catchUp();
      if (over.current) return;
      const r = switchLane(stateRef.current, dir, settings, capped.current);
      commit(r.state);
      logEvents(r.events);
    },
    [catchUp, logEvents, settings],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || !(e.key in KEYS)) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      e.preventDefault();
      if (!e.repeat) onSwitch(KEYS[e.key]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onSwitch]);

  const s = summarize(state);
  const secondsLeft = Math.max(0, Math.ceil((settings.lengthSec * 1000 - state.playedMs) / 1000));
  useEffect(() => {
    setStats([
      { key: 'timeLeft', label: 'Left', value: `${secondsLeft} s` },
      { key: 'meters', label: 'Distance', value: `${s.meters} m` },
      { key: 'nearMisses', label: 'Near misses', value: s.nearMisses },
      { key: 'hits', label: 'Hits', value: s.hits },
    ]);
  }, [secondsLeft, s.meters, s.nearMisses, s.hits, setStats]);

  return (
    <Board
      state={state}
      started={status !== 'idle'}
      paused={status === 'paused'}
      won={status === 'finished'}
      progress={Math.min(1, state.playedMs / (settings.lengthSec * 1000))}
      capped={capped.current}
      onSwitch={onSwitch}
    />
  );
}
