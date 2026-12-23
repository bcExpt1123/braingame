import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board } from './Board';
import { createGame, isOver, step, summarize, toggle, type GameEvent, type GhState } from './engine';
import type { GreenhouseSettings } from './settings';
import './greenhouse.css';

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function GreenhouseGame({ settings, status, log, setStats, finish }: GameProps<GreenhouseSettings>) {
  const [state, setState] = useState<GhState>(() => createGame(settings));
  const [flashes, setFlashes] = useState<(GameEvent | null)[]>(() => Array(settings.pots).fill(null));
  const now = usePausableClock(status);
  const r = useRef({ state, last: 0, started: false, over: false });
  const statusRef = useRef(status);
  statusRef.current = status;

  const report = useCallback(
    (events: GameEvent[]) => {
      if (!events.length) return;
      setFlashes((f) => {
        const next = [...f];
        for (const e of events) if (e.kind !== 'start' && e.kind !== 'stop') next[e.pot] = e;
        return next;
      });
      for (const e of events) {
        const p = e.plant;
        const at = Math.round(e.atMs / 100) / 10;
        if (e.kind === 'bloom') log('bloom', { pot: e.pot + 1, at, level: pct(p!.level), band: `${pct(p!.lo)}–${pct(p!.hi)}`, closeness: e.closeness, points: e.points });
        else if (e.kind === 'drown') log('drown', { pot: e.pot + 1, at, band: `${pct(p!.lo)}–${pct(p!.hi)}` });
        else if (e.kind === 'wilt') log('wilt', { pot: e.pot + 1, at, level: pct(p!.level), waitedSec: Math.round(p!.patienceMs / 100) / 10 });
        else if (e.kind === 'busy') log('busy', { pot: e.pot + 1, at });
      }
    },
    [log],
  );

  const end = useCallback(() => {
    const cur = r.current;
    if (cur.over) return;
    cur.over = true;
    const s = summarize(cur.state);
    log('time_up', { blooms: s.blooms, drowned: s.drowned, wilted: s.wilted, bestStreak: s.bestStreak });
    finish({ result: 'won', stats: { blooms: s.blooms, bloomPoints: s.bloomPoints, drowned: s.drowned, wilted: s.wilted, bestStreak: s.bestStreak } });
  }, [finish, log]);

  useEffect(() => {
    const cur = r.current;
    if (status === 'running' && !cur.started) {
      cur.started = true;
      log('round_started', { pots: settings.pots, durationSec: settings.durationSec, speed: settings.speed, band: settings.band, taps: cur.state.maxTaps });
    }
    if (status !== 'running') return;
    // Everything moves on the pausable clock, so a pause freezes the fill, the patience and the round.
    cur.last = now();
    let raf = 0;
    const frame = () => {
      if (cur.over) return;
      const t = now();
      const res = step(cur.state, t - cur.last);
      cur.last = t;
      cur.state = res.state;
      setState(res.state);
      report(res.events);
      if (isOver(res.state)) return end();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [status, now, log, report, end, settings.pots, settings.durationSec, settings.speed, settings.band]);

  const onTap = useCallback(
    (i: number) => {
      const cur = r.current;
      if (statusRef.current !== 'running' || cur.over) return;
      // Catch up to this moment first, so the tap acts on the level the player sees.
      const t = now();
      const caught = step(cur.state, t - cur.last);
      cur.last = t;
      report(caught.events);
      const res = toggle(caught.state, i);
      cur.state = res.state;
      setState(res.state);
      if (res.event) report([res.event]);
    },
    [now, report],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return;
      const k = Number(e.key);
      if (Number.isInteger(k) && k >= 1 && k <= settings.pots) {
        e.preventDefault();
        onTap(k - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onTap, settings.pots]);

  const blooms = state.blooms;
  const lost = state.drowned + state.wilted;
  const best = state.bestStreak;
  useEffect(() => {
    setStats([
      { key: 'blooms', label: 'Blooms', value: blooms },
      { key: 'lost', label: 'Lost', value: lost },
      { key: 'best', label: 'Best streak', value: best },
    ]);
  }, [blooms, lost, best, setStats]);

  const won = status === 'finished';
  return <Board state={state} started={status !== 'idle' && status !== 'stopped'} won={won} flashes={flashes} summary={won ? summarize(state) : null} onTap={onTap} />;
}
