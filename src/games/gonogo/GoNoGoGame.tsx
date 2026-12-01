import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Flash } from './Board';
import { createGame, currentTrial, earlyTap, stimulusName, summarize, tap, timeout, type GoNoGoState, type Response } from './engine';
import { windowOf, type GoNoGoSettings } from './settings';
import './gonogo.css';

/** Extra wait before the very first item. */
const LEAD_MS = 600;
const TICK_MS = 10;

type Phase = 'gap' | 'stim';

export function GoNoGoGame({ settings, status, log, setStats, finish }: GameProps<GoNoGoSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('gap');
  const [flash, setFlash] = useState<Flash | null>(null);
  const windowMs = windowOf(settings.speed).windowMs;
  const stateRef = useRef<GoNoGoState>(state);
  const phaseRef = useRef<Phase>('gap');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  /** Start of the current gap or item, on the pausable clock. */
  const phaseStart = useRef<number | null>(null);
  /** Length of the current gap. */
  const gapMs = useRef(0);
  const over = useRef(false);

  const commit = (next: GoNoGoState) => {
    stateRef.current = next;
    setState(next);
  };

  const goTo = useCallback((p: Phase, at: number) => {
    phaseRef.current = p;
    phaseStart.current = at;
    setPhase(p);
  }, []);

  useEffect(() => {
    if (status === 'running' && phaseStart.current == null) {
      const s = stateRef.current;
      gapMs.current = LEAD_MS + (s.trials[0]?.gapMs ?? 0);
      phaseStart.current = now();
      log('trials_created', { trials: s.trials.length, go: s.trials.filter((t) => t.go).length, set: settings.set, windowMs });
    }
  }, [status, now, log, settings.set, windowMs]);

  /** Logs a finished trial, then moves to the next gap or ends the round. */
  const afterTrial = useCallback(
    (prev: GoNoGoState, next: GoNoGoState, response: Response, done: boolean, at: number) => {
      const trial = currentTrial(prev)!;
      commit(next);
      log('trial', { trial: next.responses.length, go: trial.go, stimulus: stimulusName(trial), result: response.result, rtMs: response.rtMs });
      setFlash({ kind: response.result, key: performance.now() });
      if (done) {
        over.current = true;
        const s = summarize(next);
        finish({
          result: 'won',
          stats: {
            hits: s.hits,
            misses: s.misses,
            falseAlarms: s.falseAlarms,
            correctRejections: s.correctRejections,
            goAccuracy: s.goAccuracy,
            inhibition: s.inhibition,
            meanRtMs: s.hits ? s.meanRtMs : '—',
            medianRtMs: s.hits ? s.medianRtMs : '—',
            early: s.early,
          },
        });
        return;
      }
      gapMs.current = currentTrial(next)?.gapMs ?? 0;
      goTo('gap', at);
    },
    [finish, goTo, log],
  );

  // Gap → item → gap … on the pausable clock, so pausing freezes it.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (over.current || phaseStart.current == null) return;
      const elapsed = now() - phaseStart.current;
      if (phaseRef.current === 'gap') {
        if (elapsed >= gapMs.current) {
          setFlash(null);
          goTo('stim', phaseStart.current + gapMs.current);
        }
        return;
      }
      if (elapsed >= windowMs) {
        const prev = stateRef.current;
        const r = timeout(prev);
        if (r.response) afterTrial(prev, r.state, r.response, r.done, phaseStart.current + windowMs);
      }
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, windowMs, goTo, afterTrial]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'trial', label: 'Trial', value: `${Math.min(state.responses.length + 1, state.trials.length)}/${state.trials.length}` },
      { key: 'hits', label: 'Hits', value: s.hits },
      { key: 'falseAlarms', label: 'False alarms', value: s.falseAlarms },
      { key: 'medianRtMs', label: 'Median', value: s.hits ? `${s.medianRtMs} ms` : '—' },
    ]);
  }, [state, setStats]);

  const onTap = useCallback(() => {
    if (statusRef.current !== 'running' || over.current || phaseStart.current == null) return;
    const t = now();
    const prev = stateRef.current;
    if (phaseRef.current === 'gap') {
      commit(earlyTap(prev));
      log('early', { before: prev.responses.length + 1 });
      setFlash({ kind: 'early', key: performance.now() });
      return;
    }
    const r = tap(prev, t - phaseStart.current);
    if (r.response) afterTrial(prev, r.state, r.response, r.done, t);
  }, [afterTrial, log, now]);

  // Space or J taps.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea')) return;
      if (e.key !== ' ' && e.key.toLowerCase() !== 'j') return;
      // Also keeps Space from clicking a focused control button (e.g. Pause).
      e.preventDefault();
      onTap();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onTap]);

  const trial = currentTrial(state);
  return (
    <Board
      state={state}
      set={settings.set}
      started={status !== 'idle'}
      won={status === 'finished'}
      item={phase === 'stim' && trial ? trial : null}
      flash={flash}
      onTap={onTap}
    />
  );
}
