import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Flash, type Phase } from './Board';
import { createGame, currentTrial, endTrial, itemName, press, SHOW_MS, summarize, type HoldTargetState } from './engine';
import type { HoldTargetSettings } from './settings';
import './holdtarget.css';

/** How long the target is shown before the first image. */
const INTRO_MS = 3000;
/** Blank pause between the intro and the first image. */
const LEAD_MS = 700;
const TICK_MS = 10;

export function HoldTargetGame({ settings, status, log, setStats, finish }: GameProps<HoldTargetSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('idle');
  const [showing, setShowing] = useState(false);
  const [flash, setFlash] = useState<Flash | null>(null);
  const stateRef = useRef<HoldTargetState>(state);
  const phaseRef = useRef<Phase>('idle');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  /** Start of the intro or of the current trial, on the pausable clock. */
  const startAt = useRef(0);

  const commit = (next: HoldTargetState) => {
    stateRef.current = next;
    setState(next);
  };
  const goTo = useCallback((p: Phase, at: number) => {
    phaseRef.current = p;
    startAt.current = at;
    setPhase(p);
  }, []);

  useEffect(() => {
    if (status === 'running' && phaseRef.current === 'idle') {
      const s = stateRef.current;
      log('trials_created', { trials: s.trials.length, targets: s.trials.filter((t) => t.target).length, variability: settings.variability });
      goTo('intro', now());
    }
  }, [status, now, log, goTo, settings.variability]);

  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      const t = now();
      const elapsed = t - startAt.current;
      if (phaseRef.current === 'intro') {
        if (elapsed >= INTRO_MS + LEAD_MS) goTo('run', startAt.current + INTRO_MS + LEAD_MS);
        return;
      }
      if (phaseRef.current !== 'run') return;
      const prev = stateRef.current;
      const trial = currentTrial(prev);
      if (!trial) return;
      setShowing(elapsed < SHOW_MS);
      if (elapsed < trial.durationMs) return;
      const r = endTrial(prev);
      commit(r.state);
      const res = r.response!;
      log('trial', { n: r.state.responses.length, item: itemName(trial.item), target: trial.target, result: res.result, rtMs: res.rtMs });
      if (res.result === 'miss' || res.result === 'held') setFlash({ kind: res.result, key: performance.now() });
      if (r.done) {
        phaseRef.current = 'done';
        setPhase('done');
        const s = summarize(r.state);
        finish({
          result: 'won',
          stats: {
            hits: s.hits,
            misses: s.misses,
            held: s.held,
            slips: s.slips,
            holdRate: s.holdRate,
            hitRate: s.hitRate,
            medianRtMs: s.hits ? s.medianRtMs : '—',
            rtSdMs: s.hits > 1 ? s.rtSdMs : '—',
          },
        });
        return;
      }
      startAt.current += trial.durationMs;
      setShowing(true);
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, goTo, log, finish]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'trial', label: 'Trial', value: `${Math.min(state.responses.length + 1, state.trials.length)}/${state.trials.length}` },
      { key: 'held', label: 'Held back', value: `${s.held}/${s.held + s.slips}` },
      { key: 'misses', label: 'Missed presses', value: s.misses },
      { key: 'medianRtMs', label: 'Median', value: s.hits ? `${s.medianRtMs} ms` : '—' },
    ]);
  }, [state, setStats]);

  const onPress = useCallback(() => {
    if (statusRef.current !== 'running' || phaseRef.current !== 'run') return;
    const r = press(stateRef.current, now() - startAt.current);
    if (!r.result) return;
    commit(r.state);
    setFlash({ kind: r.result, key: performance.now() });
  }, [now]);

  // Space or J presses.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      if (e.key !== ' ' && e.key.toLowerCase() !== 'j') return;
      e.preventDefault();
      onPress();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onPress]);

  const trial = currentTrial(state);
  return <Board state={state} phase={phase} item={phase === 'run' && showing && trial ? trial.item : null} flash={flash} onPress={onPress} />;
}
