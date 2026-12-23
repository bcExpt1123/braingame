import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Flash } from './Board';
import { createGame, flip, isOver, step, summarize, type RsEvent, type RsState } from './engine';
import type { RailSwitcherSettings } from './settings';
import './railswitcher.css';

export function RailSwitcherGame({ settings, status, log, setStats, finish }: GameProps<RailSwitcherSettings>) {
  const [state, setState] = useState<RsState>(() => createGame(settings));
  const [flashes, setFlashes] = useState<Record<number, Flash>>({});
  const now = usePausableClock(status);
  const r = useRef({ state, last: 0, started: false, over: false, flips: 0, n: 0 });

  const report = useCallback(
    (events: RsEvent[]) => {
      const cur = r.current;
      for (const e of events) {
        const at = Math.round(cur.state.elapsedMs / 100) / 10;
        if (e.kind === 'arrive') {
          const station = cur.state.net.nodes[e.station];
          log(e.correct ? 'delivered' : 'wrong_station', { at, train: e.train.id + 1, color: e.train.color, station: station.color });
          setFlashes((f) => ({ ...f, [e.station]: { station: e.station, correct: e.correct, n: ++cur.n } }));
        } else if (e.kind === 'spawn') log('train_in', { at, train: e.train.id + 1, color: e.train.color });
        else log('station_open', { at, color: e.color });
      }
    },
    [log],
  );

  const end = useCallback(() => {
    const cur = r.current;
    if (cur.over) return;
    cur.over = true;
    const s = summarize(cur.state);
    log('time_up', { ...s, flips: cur.flips });
    finish({ result: 'won', stats: { delivered: s.delivered, wrong: s.wrong, running: s.running, spawned: s.spawned, flips: cur.flips } });
  }, [finish, log]);

  useEffect(() => {
    const cur = r.current;
    if (status === 'running' && !cur.started) {
      cur.started = true;
      log('round_started', { stations: settings.stations, durationSec: settings.durationSec, speed: settings.speed, open: cur.state.open.length });
    }
    if (status !== 'running') return;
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
  }, [status, now, report, end, log, settings.stations, settings.durationSec, settings.speed]);

  const onFlip = useCallback(
    (id: number) => {
      const cur = r.current;
      if (status !== 'running' || cur.over) return;
      cur.state = flip(cur.state, id);
      cur.flips++;
      setState(cur.state);
    },
    [status],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return;
      const k = Number(e.key);
      const sw = r.current.state.net.switches;
      if (Number.isInteger(k) && k >= 1 && k <= sw.length) {
        e.preventDefault();
        onFlip(sw[k - 1]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onFlip]);

  const { delivered, wrong } = state;
  useEffect(() => {
    setStats([
      { key: 'home', label: 'Home', value: delivered },
      { key: 'wrong', label: 'Wrong', value: wrong },
    ]);
  }, [delivered, wrong, setStats]);

  return <Board state={state} active={status === 'running'} finished={status === 'finished'} flashes={flashes} onFlip={onFlip} />;
}
