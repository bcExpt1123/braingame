import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { GameProps } from '../../core/games/types';
import { Board, drawCloud, type Feedback } from './Board';
import {
  answer,
  createCloud,
  createGame,
  currentTrial,
  currentViewMs,
  DOT_SPEED,
  levelOf,
  pct,
  REDUCED_MOTION_SPEED,
  RESPONSE_LIMIT_MS,
  rerollTrial,
  STEP_MS,
  stepCloud,
  summarize,
  timeout,
  type Cloud,
  type Dir,
  type DriftDotsState,
  type TrialRecord,
} from './engine';
import { prefersReducedMotion } from './motion';
import type { DriftDotsSettings } from './settings';
import './driftdots.css';

/** How long the answer stays up before the next trial. */
const FEEDBACK_MS = 800;
/** In 8-direction mode, a second arrow key within this time makes a diagonal. */
const CHORD_MS = 120;
/** At most this many cloud steps are caught up in one frame (after a stall the cloud just jumps less). */
const MAX_CATCH_UP_STEPS = 6;

/**
 * fix: eyes on the + · view: the dots move · respond: the dots are gone, waiting for an answer ·
 * feedback: showing the answer · hold: paused or not started (a pause throws away the trial in progress;
 * it is replayed with a new cloud).
 */
export type Phase = 'hold' | 'fix' | 'view' | 'respond' | 'feedback' | 'done';

const ARROWS: Record<string, 'up' | 'down' | 'left' | 'right'> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
/** Number pad layout: 8 is up, 9 up-right, … */
const PAD: Record<string, Dir> = { '8': 'up', '9': 'up-right', '6': 'right', '3': 'down-right', '2': 'down', '1': 'down-left', '4': 'left', '7': 'up-left' };

/** Two held arrows as one direction (null if they don't make one). */
function combine(keys: Set<string>): Dir | null {
  const v = keys.has('up') ? 'up' : keys.has('down') ? 'down' : null;
  const h = keys.has('left') ? 'left' : keys.has('right') ? 'right' : null;
  if (v && h) return `${v}-${h}` as Dir;
  return null;
}

/** The time of an input event on the performance.now() clock. */
function eventTime(e: { timeStamp: number }): number {
  const t = performance.now();
  return e.timeStamp > 0 && e.timeStamp <= t && t - e.timeStamp < 1000 ? e.timeStamp : t;
}

export function DriftDotsGame({ settings, status, log, setStats, finish }: GameProps<DriftDotsSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('hold');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [nudge, setNudge] = useState(0);
  const slow = useRef(prefersReducedMotion());
  const stateRef = useRef<DriftDotsState>(state);
  const phaseRef = useRef<Phase>('hold');
  const statusRef = useRef(status);
  statusRef.current = status;
  const phaseStart = useRef(0);
  const phaseLength = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cloud = useRef<Cloud | null>(null);
  const steps = useRef(0);
  /** performance.now() when the dots first showed. */
  const dotsOn = useRef(0);
  const logged = useRef(false);
  const chord = useRef<{ keys: Set<string>; at: number; timer: number } | null>(null);

  const commit = (next: DriftDotsState) => {
    stateRef.current = next;
    setState(next);
  };

  const goTo = useCallback((p: Phase, length = 0) => {
    phaseRef.current = p;
    phaseStart.current = performance.now();
    phaseLength.current = length;
    setPhase(p);
  }, []);

  const clearCanvas = () => drawCloud(canvasRef.current, null);

  const clearChord = () => {
    if (chord.current) window.clearTimeout(chord.current.timer);
    chord.current = null;
  };

  const startTrial = useCallback(() => {
    const trial = currentTrial(stateRef.current);
    if (!trial) return;
    setFeedback(null);
    cloud.current = null;
    clearCanvas();
    goTo('fix', trial.fixationMs);
  }, [goTo]);

  useEffect(() => {
    if (status === 'running') {
      if (!logged.current) {
        logged.current = true;
        log('trials_created', { trials: settings.trials, directions: settings.directions, viewMs: settings.viewMs, slowDots: slow.current });
      }
      if (phaseRef.current === 'hold') startTrial();
    } else if (status === 'paused' && phaseRef.current !== 'hold' && phaseRef.current !== 'done') {
      if (phaseRef.current !== 'feedback') commit(rerollTrial(stateRef.current));
      clearChord();
      setFeedback(null);
      cloud.current = null;
      clearCanvas();
      goTo('hold');
    }
  }, [status, log, settings.trials, settings.directions, settings.viewMs, startTrial, goTo]);

  const afterTrial = useCallback(
    (r: { state: DriftDotsState; record: TrialRecord; done: boolean }) => {
      clearChord();
      cloud.current = null;
      clearCanvas();
      commit(r.state);
      const rec = r.record;
      log('trial', {
        trial: r.state.records.length,
        dir: rec.dir,
        answer: rec.answer,
        result: rec.result,
        rtMs: rec.rtMs,
        coherence: rec.coherence,
        viewMs: rec.viewMs,
        level: rec.level,
        nextCoherence: r.state.coherence,
      });
      setFeedback({ record: rec, key: r.state.records.length });
      if (!r.done) {
        goTo('feedback', FEEDBACK_MS);
        return;
      }
      goTo('done');
      const s = summarize(r.state);
      finish({
        result: 'won',
        stats: {
          correct: s.correct,
          wrong: s.wrong,
          timeouts: s.timeouts,
          accuracy: s.accuracy,
          correctPoints: s.correctPoints,
          threshold: pct(s.threshold),
          bestCoherence: s.correct ? pct(s.bestCoherence) : '—',
          medianRtMs: s.correct ? s.medianRtMs : '—',
          reversals: s.reversals,
          topLevel: s.topLevel,
        },
      });
    },
    [finish, goTo, log],
  );

  // The trial clock and the cloud, frame by frame.
  useEffect(() => {
    if (status !== 'running') return;
    let frame = 0;
    const speed = slow.current ? REDUCED_MOTION_SPEED : DOT_SPEED;
    const loop = () => {
      const p = phaseRef.current;
      const now = performance.now();
      const elapsed = now - phaseStart.current;
      const trial = currentTrial(stateRef.current);
      if (p === 'fix' && elapsed >= phaseLength.current && trial) {
        cloud.current = createCloud(trial.seed);
        steps.current = 0;
        flushSync(() => goTo('view', currentViewMs(stateRef.current)));
        dotsOn.current = phaseStart.current;
        drawCloud(canvasRef.current, cloud.current);
      } else if (p === 'view' && trial && cloud.current) {
        if (elapsed >= phaseLength.current) {
          cloud.current = null;
          clearCanvas();
          flushSync(() => goTo('respond'));
        } else {
          const due = Math.min(Math.floor(elapsed / STEP_MS) - steps.current, MAX_CATCH_UP_STEPS);
          for (let i = 0; i < due; i++) stepCloud(cloud.current, trial.dir, stateRef.current.coherence, speed);
          steps.current = Math.floor(elapsed / STEP_MS);
          drawCloud(canvasRef.current, cloud.current);
        }
      } else if (p === 'respond' && now - dotsOn.current >= RESPONSE_LIMIT_MS) {
        afterTrial(timeout(stateRef.current));
      } else if (p === 'feedback' && elapsed >= phaseLength.current) {
        startTrial();
      }
      if (phaseRef.current !== 'done') frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, goTo, afterTrial, startTrial]);

  const onAnswer = useCallback(
    (dir: Dir, at: number) => {
      if (statusRef.current !== 'running') return;
      const p = phaseRef.current;
      if (p === 'fix') {
        setNudge((n) => n + 1);
        return;
      }
      if (p !== 'view' && p !== 'respond') return;
      afterTrial(answer(stateRef.current, dir, at - dotsOn.current));
    },
    [afterTrial],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const eight = settings.directions === 8;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      const padDir = eight ? PAD[e.code.startsWith('Numpad') ? e.code.slice(6) : e.key] : undefined;
      if (padDir) {
        e.preventDefault();
        onAnswer(padDir, eventTime(e));
        return;
      }
      const arrow = ARROWS[e.key];
      if (!arrow) return;
      e.preventDefault();
      const at = eventTime(e);
      if (!eight) {
        onAnswer(arrow, at);
        return;
      }
      // 8 directions: wait a moment for a second arrow that makes a diagonal.
      if (!chord.current) {
        const c = { keys: new Set<string>([arrow]), at, timer: 0 };
        c.timer = window.setTimeout(() => {
          if (chord.current !== c) return;
          chord.current = null;
          onAnswer(arrow, c.at);
        }, CHORD_MS);
        chord.current = c;
        return;
      }
      const c = chord.current;
      c.keys.add(arrow);
      const diag = combine(c.keys);
      if (diag) {
        clearChord();
        onAnswer(diag, c.at);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      clearChord();
    };
  }, [status, settings.directions, onAnswer]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'trial', label: 'Trial', value: `${Math.min(state.records.length + 1, state.trials.length)}/${state.trials.length}` },
      { key: 'coherence', label: 'Together', value: pct(state.coherence) },
      { key: 'level', label: 'Level', value: levelOf(state.coherence) },
      { key: 'accuracy', label: 'Right', value: state.records.length ? `${s.accuracy}%` : '—' },
    ]);
  }, [state, setStats]);

  return (
    <Board
      state={state}
      directions={settings.directions}
      phase={phase}
      feedback={feedback}
      nudge={nudge}
      slow={slow.current}
      started={status !== 'idle'}
      paused={status === 'paused'}
      won={status === 'finished'}
      canvasRef={canvasRef}
      onAnswer={(dir, e) => onAnswer(dir, eventTime(e))}
    />
  );
}
