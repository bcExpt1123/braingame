import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board } from './Board';
import { activeChange, createGame, isOver, pressCenter, pressLight, resolve, summarize, visibleLights, type EwState, type ResolveEvent } from './engine';
import type { EdgeWatchSettings } from './settings';
import './edgewatch.css';

type Fx = { n: number; kind: 'ok' | 'bad' } | null;

export function EdgeWatchGame({ settings, status, log, setStats, finish }: GameProps<EdgeWatchSettings>) {
  const [state, setState] = useState<EwState>(() => createGame(settings));
  const [t, setT] = useState(0);
  const [centerFx, setCenterFx] = useState<Fx>(null);
  const [lightFx, setLightFx] = useState<Fx>(null);
  const clock = usePausableClock(status);
  const r = useRef({ state, started: false, over: false, t0: 0 });
  // The pausable clock is not zero-based: measure from the moment the run starts.
  const now = useCallback(() => clock() - r.current.t0, [clock]);
  const statusRef = useRef(status);
  statusRef.current = status;

  const logResolved = useCallback(
    (events: ResolveEvent[]) => {
      for (const e of events) {
        if (e.kind === 'missed') log('light_missed', { light: e.light.id + 1, at: e.light.atMs, angle: e.light.angle });
        else if (e.kind === 'lapse') log('center_missed', { at: e.change.atMs });
        else log('center_held', { at: e.change.atMs });
      }
    },
    [log],
  );

  const sync = useCallback(
    (time: number) => {
      const cur = r.current;
      const res = resolve(cur.state, time);
      cur.state = res.state;
      logResolved(res.events);
      return res.state;
    },
    [logResolved],
  );

  const end = useCallback(() => {
    const cur = r.current;
    if (cur.over) return;
    cur.over = true;
    const s = summarize(cur.state);
    log('watch_over', { seen: s.seen, lights: s.lights, falseAlarms: s.falseAlarms, medianRtMs: s.medianRtMs, centerShare: Math.round(s.centerShare * 100) });
    finish({ result: 'won', stats: { seen: s.seen, lights: s.lights, missed: s.missed, falseAlarms: s.falseAlarms, speedPoints: s.speedPoints, centerShare: s.centerShare, medianRtMs: s.medianRtMs ?? 0 } });
  }, [finish, log]);

  useEffect(() => {
    const cur = r.current;
    if (status === 'running' && !cur.started) {
      cur.started = true;
      cur.t0 = clock();
      log('watch_started', { brightness: settings.brightness, distance: settings.distance, durationSec: settings.durationSec, center: settings.center, lights: cur.state.lights.length, changes: cur.state.center.length });
    }
    if (status !== 'running') return;
    let raf = 0;
    const frame = () => {
      if (cur.over) return;
      const time = Math.min(now(), cur.state.durationMs);
      setState(sync(time));
      setT(time);
      if (isOver(cur.state, time)) return end();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [status, clock, now, sync, end, log, settings.brightness, settings.distance, settings.durationSec, settings.center]);

  const onLight = useCallback(() => {
    const cur = r.current;
    if (statusRef.current !== 'running' || cur.over) return;
    const time = now();
    const res = pressLight(sync(time), time);
    cur.state = res.state;
    setState(res.state);
    const ok = res.result.kind === 'seen';
    setLightFx((f) => ({ n: (f?.n ?? 0) + 1, kind: ok ? 'ok' : 'bad' }));
    if (res.result.kind === 'seen') log('light_seen', { light: res.result.light.id + 1, at: res.result.light.atMs, angle: res.result.light.angle, rtMs: res.result.light.rtMs });
    else log('false_alarm', { at: Math.round(time) });
  }, [now, sync, log]);

  const onCenter = useCallback(() => {
    const cur = r.current;
    if (statusRef.current !== 'running' || cur.over) return;
    const time = now();
    const res = pressCenter(sync(time), time);
    cur.state = res.state;
    setState(res.state);
    setCenterFx((f) => ({ n: (f?.n ?? 0) + 1, kind: res.result.kind === 'hit' ? 'ok' : 'bad' }));
    if (res.result.kind === 'hit') log('center_hit', { at: res.result.change.atMs, rtMs: res.result.change.rtMs });
    else if (res.result.kind === 'lure') log('center_lure', { at: res.result.change.atMs });
    else log('center_stray', { at: Math.round(time) });
  }, [now, sync, log]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return;
      if (e.key === ' ') {
        // Space would also click whatever button has focus; it belongs to the middle task here.
        e.preventDefault();
        if (!e.repeat) onCenter();
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        if (!e.repeat) onLight();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [status, onCenter, onLight]);

  const summary = summarize(state);
  const seen = summary.seen;
  const falseAlarms = summary.falseAlarms;
  const share = Math.round(summary.centerShare * 100);
  useEffect(() => {
    setStats([
      { key: 'seen', label: 'Lights', value: seen },
      { key: 'false', label: 'False alarms', value: falseAlarms },
      { key: 'middle', label: 'Middle task', value: `${share}%` },
    ]);
  }, [seen, falseAlarms, share, setStats]);

  const finished = status === 'finished';
  return (
    <Board
      state={state}
      brightness={settings.brightness}
      visible={status === 'running' ? visibleLights(state, t) : []}
      change={status === 'running' ? activeChange(state, t) : null}
      running={status === 'running'}
      finished={finished}
      summary={finished ? summary : null}
      centerFx={centerFx}
      lightFx={lightFx}
      onCenter={onCenter}
      onLight={onLight}
    />
  );
}
