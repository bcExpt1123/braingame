import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Flash } from './Board';
import { answer, createGame, currentTrial, dirsFor, flockText, summarize, timeout, type Dir, type FlockState, type Response } from './engine';
import { RESPONSE_MS, type FlockSettings } from './settings';
import './flock.css';

/** Extra wait before the very first trial. */
const LEAD_MS = 600;
const TICK_MS = 10;

const KEY_DIRS: Record<string, Dir> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };

type Phase = 'gap' | 'stim';

export function FlockGame({ settings, status, log, setStats, finish }: GameProps<FlockSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('gap');
  const [flash, setFlash] = useState<Flash | null>(null);
  const stateRef = useRef<FlockState>(state);
  const phaseRef = useRef<Phase>('gap');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  /** Start of the current gap or trial, on the pausable clock. */
  const phaseStart = useRef<number | null>(null);
  const gapMs = useRef(0);
  const over = useRef(false);
  const allowed = dirsFor(settings.directions);

  const commit = (next: FlockState) => {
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
      log('trials_created', {
        trials: s.trials.length,
        incongruent: s.trials.filter((t) => !t.congruent).length,
        directions: settings.directions,
        motion: settings.motion,
      });
    }
  }, [status, now, log, settings.directions, settings.motion]);

  /** Logs a finished trial, then moves to the next gap or ends the round. */
  const afterTrial = useCallback(
    (prev: FlockState, next: FlockState, response: Response, done: boolean, at: number) => {
      const trial = currentTrial(prev)!;
      commit(next);
      log('trial', {
        trial: next.responses.length,
        flock: flockText(trial),
        target: trial.target,
        congruent: trial.congruent,
        drift: trial.drift,
        result: response.result,
        answer: response.answer,
        rtMs: response.rtMs,
      });
      setFlash({ kind: response.result, key: performance.now() });
      if (done) {
        over.current = true;
        const s = summarize(next);
        finish({
          result: 'won',
          stats: {
            correct: s.correct,
            wrong: s.wrong,
            misses: s.misses,
            accuracy: s.accuracy,
            medianRtMs: s.correct ? s.medianRtMs : '—',
            meanRtMs: s.correct ? s.meanRtMs : '—',
            congruentRtMs: s.congruentRtMs || '—',
            incongruentRtMs: s.incongruentRtMs || '—',
            interferenceMs: s.congruentRtMs && s.incongruentRtMs ? s.interferenceMs : '—',
            congruentAccuracy: s.congruentAccuracy,
            incongruentAccuracy: s.incongruentAccuracy,
          },
        });
        return;
      }
      gapMs.current = currentTrial(next)?.gapMs ?? 0;
      goTo('gap', at);
    },
    [finish, goTo, log],
  );

  // Gap → arrows → gap … on the pausable clock, so pausing freezes it.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (over.current || phaseStart.current == null) return;
      const elapsed = now() - phaseStart.current;
      if (phaseRef.current === 'gap') {
        if (elapsed >= gapMs.current) {
          setFlash(null);
          // Time the answer from when the arrows actually go up (this tick), not from when the gap was due to end.
          goTo('stim', now());
        }
        return;
      }
      if (elapsed >= RESPONSE_MS) {
        const prev = stateRef.current;
        const r = timeout(prev);
        if (r.response) afterTrial(prev, r.state, r.response, r.done, phaseStart.current + RESPONSE_MS);
      }
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, goTo, afterTrial]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'trial', label: 'Trial', value: `${Math.min(state.responses.length + 1, state.trials.length)}/${state.trials.length}` },
      { key: 'correct', label: 'Correct', value: s.correct },
      // Not 'wrong': that key holds wrong answers alone in the finish stats.
      { key: 'errors', label: 'Wrong', value: s.wrong + s.misses },
      { key: 'medianRtMs', label: 'Median', value: s.correct ? `${s.medianRtMs} ms` : '—' },
    ]);
  }, [state, setStats]);

  const onAnswer = useCallback(
    (dir: Dir) => {
      // Answers in the blank gap are ignored: there is nothing to answer yet.
      if (statusRef.current !== 'running' || over.current || phaseStart.current == null || phaseRef.current !== 'stim') return;
      const t = now();
      const prev = stateRef.current;
      // The tick may be late (a busy main thread): an answer after the window is still a timeout.
      const late = t - phaseStart.current >= RESPONSE_MS;
      const r = late ? timeout(prev) : answer(prev, dir, t - phaseStart.current);
      if (r.response) afterTrial(prev, r.state, r.response, r.done, t);
    },
    [afterTrial, now],
  );

  // Arrow keys answer.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea')) return;
      const dir = KEY_DIRS[e.key];
      if (!dir || !allowed.includes(dir)) return;
      // Also keeps the page from scrolling.
      e.preventDefault();
      onAnswer(dir);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onAnswer, allowed]);

  const trial = currentTrial(state);
  return (
    <Board
      state={state}
      dirs={allowed}
      // A stopped board is a fresh one that will never run: show it like before Start.
      started={status !== 'idle' && status !== 'stopped'}
      paused={status === 'paused'}
      won={status === 'finished'}
      trial={phase === 'stim' && trial ? trial : null}
      flash={flash}
      onAnswer={onAnswer}
    />
  );
}
