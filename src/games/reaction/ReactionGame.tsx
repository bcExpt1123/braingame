import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { GameProps } from '../../core/games/types';
import { Board, type Flash } from './Board';
import { createGame, currentTrial, falseStart, press, rerollForeperiod, summarize, timeout, type ReactionState, type Response } from './engine';
import { CHOICE_KEYS, RESPONSE_WINDOW_MS, type ReactionSettings } from './settings';
import './reaction.css';

/** How long the result of a trial stays up before the next wait starts. */
const FEEDBACK_MS = 800;
const FALSE_START_FEEDBACK_MS = 1100;

/**
 * wait: dark, the light can come on any moment · stim: the light is on · feedback: showing the last result ·
 * hold: paused or not started (a pause throws away the trial in progress; it is replayed with a new wait).
 */
type Phase = 'hold' | 'wait' | 'stim' | 'feedback' | 'done';

/**
 * The time of an input event on the performance.now() clock. Event timestamps are taken when the
 * key or pointer went down, so they are not delayed by a busy main thread.
 */
function eventTime(e: { timeStamp: number }): number {
  const t = performance.now();
  return e.timeStamp > 0 && e.timeStamp <= t && t - e.timeStamp < 1000 ? e.timeStamp : t;
}

export function ReactionGame({ settings, status, log, setStats, finish }: GameProps<ReactionSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('hold');
  const [flash, setFlash] = useState<Flash | null>(null);
  const stateRef = useRef<ReactionState>(state);
  const phaseRef = useRef<Phase>('hold');
  const statusRef = useRef(status);
  statusRef.current = status;
  /** performance.now() when the current phase began (for stim: when the light was drawn). */
  const phaseStart = useRef(0);
  const phaseLength = useRef(0);
  const logged = useRef(false);

  const commit = (next: ReactionState) => {
    stateRef.current = next;
    setState(next);
  };

  const goTo = useCallback((p: Phase, length = 0) => {
    phaseRef.current = p;
    phaseStart.current = performance.now();
    phaseLength.current = length;
    setPhase(p);
  }, []);

  const startWait = useCallback(() => {
    const trial = currentTrial(stateRef.current);
    if (trial) goTo('wait', trial.foreperiodMs);
  }, [goTo]);

  // Start, pause and resume. A pause in the middle of a trial cancels it; it comes back with a new wait.
  useEffect(() => {
    if (status === 'running') {
      if (!logged.current) {
        logged.current = true;
        const s = stateRef.current;
        log('trials_created', { trials: s.trials.length, lights: s.lights });
      }
      if (phaseRef.current === 'hold') startWait();
    } else if (status === 'paused' && (phaseRef.current === 'wait' || phaseRef.current === 'stim' || phaseRef.current === 'feedback')) {
      if (phaseRef.current !== 'feedback') commit(rerollForeperiod(stateRef.current));
      setFlash(null);
      goTo('hold');
    }
  }, [status, log, startWait, goTo]);

  const afterResponse = useCallback(
    (next: ReactionState, response: Response, done: boolean) => {
      commit(next);
      const trial = next.trials[next.responses.length - 1];
      log('trial', { trial: next.responses.length, lights: next.lights, light: trial.light + 1, pressed: response.pressed == null ? null : response.pressed + 1, result: response.result, rtMs: response.rtMs });
      setFlash({ kind: response.result, rtMs: response.rtMs, key: performance.now() });
      if (!done) {
        goTo('feedback', FEEDBACK_MS);
        return;
      }
      goTo('done');
      const s = summarize(next);
      const ms = (v: number) => (s.hits ? v : '—');
      finish({
        result: 'won',
        stats: {
          hits: s.hits,
          wrong: s.wrong,
          misses: s.misses,
          falseStarts: s.falseStarts,
          accuracy: s.accuracy,
          medianRtMs: ms(s.medianRtMs),
          meanRtMs: ms(s.meanRtMs),
          bestRtMs: ms(s.bestRtMs),
          spreadMs: ms(s.spreadMs),
        },
      });
    },
    [finish, goTo, log],
  );

  // The trial clock. Frames, not intervals, so the light comes on in the first frame it can.
  useEffect(() => {
    if (status !== 'running') return;
    let frame = 0;
    const loop = () => {
      const p = phaseRef.current;
      const elapsed = performance.now() - phaseStart.current;
      if (p === 'wait' && elapsed >= phaseLength.current) {
        setFlash(null);
        // Draw the light now, in this frame, and start timing when it is on screen.
        flushSync(() => goTo('stim', RESPONSE_WINDOW_MS));
      } else if (p === 'stim' && elapsed >= phaseLength.current) {
        const r = timeout(stateRef.current);
        if (r.response) afterResponse(r.state, r.response, r.done);
      } else if (p === 'feedback' && elapsed >= phaseLength.current) {
        startWait();
      }
      if (phaseRef.current !== 'done') frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, goTo, afterResponse, startWait]);

  const onPress = useCallback(
    (light: number, at: number) => {
      if (statusRef.current !== 'running') return;
      const p = phaseRef.current;
      const prev = stateRef.current;
      if (p === 'wait') {
        commit(falseStart(prev));
        log('false_start', { trial: prev.responses.length + 1, early: true });
        setFlash({ kind: 'early', rtMs: null, key: performance.now() });
        goTo('feedback', FALSE_START_FEEDBACK_MS);
        return;
      }
      if (p !== 'stim') return;
      const rt = at - phaseStart.current;
      const r = press(prev, light, rt);
      if (r.kind === 'false_start') {
        commit(r.state);
        log('false_start', { trial: prev.responses.length + 1, rtMs: Math.max(0, Math.round(rt)) });
        setFlash({ kind: 'early', rtMs: null, key: performance.now() });
        goTo('feedback', FALSE_START_FEEDBACK_MS);
        return;
      }
      afterResponse(r.state, r.response, r.done);
    },
    [afterResponse, goTo, log],
  );

  // Keys: Space or J with one light; the keys under the lights (or 1–4) with several.
  useEffect(() => {
    if (status !== 'running') return;
    const keys = state.lights === 1 ? null : CHOICE_KEYS[state.lights as 2 | 3 | 4].map((k) => k.toLowerCase());
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      const k = e.key.toLowerCase();
      let light = -1;
      if (!keys) {
        if (k === ' ' || k === 'j') light = 0;
      } else {
        light = keys.indexOf(k);
        const digit = Number(k);
        if (light < 0 && Number.isInteger(digit) && digit >= 1 && digit <= keys.length) light = digit - 1;
      }
      if (light < 0) return;
      // Also keeps Space from clicking a focused control button (e.g. Pause).
      e.preventDefault();
      onPress(light, eventTime(e));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onPress, state.lights]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'trial', label: 'Trial', value: `${Math.min(state.responses.length + 1, state.trials.length)}/${state.trials.length}` },
      { key: 'medianRtMs', label: 'Median', value: s.hits ? `${s.medianRtMs} ms` : '—' },
      { key: 'bestRtMs', label: 'Best', value: s.hits ? `${s.bestRtMs} ms` : '—' },
      { key: 'falseStarts', label: 'False starts', value: s.falseStarts },
    ]);
  }, [state, setStats]);

  const trial = currentTrial(state);
  return (
    <Board
      state={state}
      started={status !== 'idle'}
      paused={status === 'paused'}
      won={status === 'finished'}
      lit={phase === 'stim' && trial ? trial.light : null}
      waiting={phase === 'wait'}
      flash={flash}
      onPress={(light, e) => onPress(light, eventTime(e))}
    />
  );
}
