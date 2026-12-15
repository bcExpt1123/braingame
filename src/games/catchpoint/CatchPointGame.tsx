import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { GameProps } from '../../core/games/types';
import { Board, type Reveal } from './Board';
import { createGame, crossMs, currentTrial, LATE_LIMIT_MS, miss, positionAt, press, rerollTrial, summarize, type CatchPointState, type TrialRecord } from './engine';
import { type CatchPointSettings } from './settings';
import './catchpoint.css';

/** The ball sits at the start for a random 0.7–1.3 s before it rolls. */
const READY_MIN_MS = 700;
const READY_SPREAD_MS = 600;
/** How long the result of a trial stays up before the next one. */
const FEEDBACK_MS = 1400;

/**
 * ready: the ball waits at the start · run: it is rolling (visible, then covered) · feedback: showing where it
 * really was · hold: paused or not started (a pause throws away the trial in progress; a new one replaces it).
 */
export type Phase = 'hold' | 'ready' | 'run' | 'feedback' | 'done';

/**
 * The time of an input event on the performance.now() clock. Event timestamps are taken when the key or
 * pointer went down, so they are not delayed by a busy main thread.
 */
function eventTime(e: { timeStamp: number }): number {
  const t = performance.now();
  return e.timeStamp > 0 && e.timeStamp <= t && t - e.timeStamp < 1000 ? e.timeStamp : t;
}

export function CatchPointGame({ settings, status, log, setStats, finish }: GameProps<CatchPointSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('hold');
  const [ballX, setBallX] = useState<number | null>(null);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [nudge, setNudge] = useState(0);
  const stateRef = useRef<CatchPointState>(state);
  const phaseRef = useRef<Phase>('hold');
  const statusRef = useRef(status);
  statusRef.current = status;
  /** performance.now() when the current phase began; for run, when the ball started rolling on screen. */
  const phaseStart = useRef(0);
  const phaseLength = useRef(0);
  const logged = useRef(false);

  const commit = (next: CatchPointState) => {
    stateRef.current = next;
    setState(next);
  };

  const goTo = useCallback((p: Phase, length = 0) => {
    phaseRef.current = p;
    phaseStart.current = performance.now();
    phaseLength.current = length;
    setPhase(p);
  }, []);

  const startReady = useCallback(() => {
    const trial = currentTrial(stateRef.current);
    if (!trial) return;
    setReveal(null);
    setBallX(trial.startX);
    goTo('ready', READY_MIN_MS + Math.random() * READY_SPREAD_MS);
  }, [goTo]);

  // Start, pause and resume. A pause mid-trial throws it away; a fresh trial takes its place.
  useEffect(() => {
    if (status === 'running') {
      if (!logged.current) {
        logged.current = true;
        log('trials_created', { trials: settings.trials, cover: settings.cover, speedChanges: settings.speedChanges });
      }
      if (phaseRef.current === 'hold') startReady();
    } else if (status === 'paused' && (phaseRef.current === 'ready' || phaseRef.current === 'run' || phaseRef.current === 'feedback')) {
      if (phaseRef.current !== 'feedback') commit(rerollTrial(stateRef.current, settings));
      goTo('hold');
    }
  }, [status, log, settings, startReady, goTo]);

  const afterTrial = useCallback(
    (next: CatchPointState, record: TrialRecord, done: boolean, x: number | null) => {
      commit(next);
      const n = next.records.length;
      log('trial', { trial: n, kind: record.kind, errorMs: record.errorMs, points: record.points, level: record.level, speedChangePct: record.speedChangePct });
      const trial = next.trials[n - 1];
      setReveal({ x, lineX: trial.lineX, record, key: n });
      if (!done) {
        goTo('feedback', FEEDBACK_MS);
        return;
      }
      goTo('done');
      const s = summarize(next);
      const pressed = s.hits + s.off > 0;
      finish({
        result: 'won',
        stats: {
          points: s.points,
          hits: s.hits,
          off: s.off,
          misses: s.misses,
          perfect: s.perfect,
          avgErrorMs: pressed ? s.avgErrorMs : '—',
          medianErrorMs: pressed ? s.medianErrorMs : '—',
          biasMs: pressed ? s.biasMs : '—',
          early: s.early,
          late: s.late,
          bestErrorMs: pressed ? s.bestErrorMs : '—',
        },
      });
    },
    [finish, goTo, log],
  );

  // The trial clock. Frames, not intervals: the ball is drawn where it is at each frame.
  useEffect(() => {
    if (status !== 'running') return;
    let frame = 0;
    const loop = () => {
      const p = phaseRef.current;
      const trial = currentTrial(stateRef.current);
      const elapsed = performance.now() - phaseStart.current;
      if (p === 'ready' && elapsed >= phaseLength.current) {
        // Start the clock when the first rolling frame is committed.
        flushSync(() => goTo('run'));
      } else if (p === 'run' && trial) {
        const total = crossMs(trial);
        if (elapsed >= total + LATE_LIMIT_MS) {
          const r = miss(stateRef.current);
          afterTrial(r.state, r.record, r.done, null);
        } else {
          setBallX(positionAt(trial, elapsed));
        }
      } else if (p === 'feedback' && elapsed >= phaseLength.current) {
        startReady();
      }
      if (phaseRef.current !== 'done') frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, goTo, afterTrial, startReady]);

  const onPress = useCallback(
    (at: number) => {
      if (statusRef.current !== 'running') return;
      const p = phaseRef.current;
      if (p === 'ready') {
        // Too soon: the ball hasn't started. No penalty, just a nudge.
        setNudge((n) => n + 1);
        return;
      }
      if (p !== 'run') return;
      const trial = currentTrial(stateRef.current);
      if (!trial) return;
      const ms = at - phaseStart.current;
      const r = press(stateRef.current, ms - crossMs(trial));
      afterTrial(r.state, r.record, r.done, positionAt(trial, ms));
    },
    [afterTrial],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      const k = e.key.toLowerCase();
      if (k !== ' ' && k !== 'j') return;
      // Also keeps Space from clicking a focused control button (e.g. Pause).
      e.preventDefault();
      onPress(eventTime(e));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onPress]);

  useEffect(() => {
    const s = summarize(state);
    const pressed = s.hits + s.off > 0;
    setStats([
      { key: 'trial', label: 'Trial', value: `${Math.min(state.records.length + 1, state.trials.length)}/${state.trials.length}` },
      { key: 'points', label: 'Points', value: s.points },
      { key: 'avgErrorMs', label: 'Avg error', value: pressed ? `${s.avgErrorMs} ms` : '—' },
      { key: 'bias', label: 'Lean', value: !pressed ? '—' : Math.abs(s.biasMs) < 10 ? 'even' : `${Math.abs(s.biasMs)} ms ${s.biasMs < 0 ? 'early' : 'late'}` },
    ]);
  }, [state, setStats]);

  return (
    <Board
      state={state}
      trial={currentTrial(state) ?? state.trials[state.trials.length - 1]}
      phase={phase}
      ballX={ballX}
      reveal={reveal}
      nudge={nudge}
      started={status !== 'idle'}
      paused={status === 'paused'}
      won={status === 'finished'}
      onPress={(e) => onPress(eventTime(e))}
    />
  );
}
