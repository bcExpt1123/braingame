import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { GameProps } from '../../core/games/types';
import { seededRng } from '../../core/utils/random';
import { prefersReducedMotion } from '../driftdots/motion';
import { Board, drawPatches, type Feedback } from './Board';
import {
  answer,
  createGame,
  createPatches,
  currentStage,
  currentTrial,
  DOT_SPEED,
  pctOf,
  REDUCED_MOTION_SPEED,
  RESPONSE_LIMIT_MS,
  rerollTrial,
  STEP_MS,
  stepPatches,
  summarize,
  timeout,
  type EdgeMotionState,
  type Patch,
  type TrialRecord,
} from './engine';
import type { EdgeMotionSettings } from './settings';
import './edgemotion.css';

/** How long the answer stays up before the next trial. */
const FEEDBACK_MS = 1000;
/** At most this many steps are caught up in one frame. */
const MAX_CATCH_UP_STEPS = 6;

/**
 * fix: eyes on the middle · view: the patches move · respond: they are gone, waiting for a tap ·
 * feedback: showing the answer · hold: paused or not started (a pause replays the trial with new patches).
 */
export type Phase = 'hold' | 'fix' | 'view' | 'respond' | 'feedback' | 'done';

function eventTime(e: { timeStamp: number }): number {
  const t = performance.now();
  return e.timeStamp > 0 && e.timeStamp <= t && t - e.timeStamp < 1000 ? e.timeStamp : t;
}

export function EdgeMotionGame({ settings, status, log, setStats, finish }: GameProps<EdgeMotionSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('hold');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [nudge, setNudge] = useState(0);
  const slow = useRef(prefersReducedMotion());
  const stateRef = useRef<EdgeMotionState>(state);
  const phaseRef = useRef<Phase>('hold');
  const statusRef = useRef(status);
  statusRef.current = status;
  const phaseStart = useRef(0);
  const phaseLength = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const patches = useRef<Patch[] | null>(null);
  /** The patches of the last trial, kept to show their drift as feedback. */
  const [shownPatches, setShownPatches] = useState<Patch[] | null>(null);
  const steps = useRef(0);
  const rng = useRef(seededRng(1));
  const dotsOn = useRef(0);
  const logged = useRef(false);

  const commit = (next: EdgeMotionState) => {
    stateRef.current = next;
    setState(next);
  };

  const goTo = useCallback((p: Phase, length = 0) => {
    phaseRef.current = p;
    phaseStart.current = performance.now();
    phaseLength.current = length;
    setPhase(p);
  }, []);

  const clearCanvas = () => drawPatches(canvasRef.current, null);

  const startTrial = useCallback(() => {
    const trial = currentTrial(stateRef.current);
    if (!trial) return;
    setFeedback(null);
    setShownPatches(null);
    patches.current = null;
    clearCanvas();
    goTo('fix', trial.fixationMs);
  }, [goTo]);

  useEffect(() => {
    if (status === 'running') {
      if (!logged.current) {
        logged.current = true;
        log('trials_created', { trials: settings.trials, patches: settings.patches, viewMs: settings.viewMs, distance: pctOf(currentStage(stateRef.current).distance), slowDots: slow.current });
      }
      if (phaseRef.current === 'hold') startTrial();
    } else if (status === 'paused' && phaseRef.current !== 'hold' && phaseRef.current !== 'done') {
      if (phaseRef.current !== 'feedback') commit(rerollTrial(stateRef.current));
      setFeedback(null);
      setShownPatches(null);
      patches.current = null;
      clearCanvas();
      goTo('hold');
    }
  }, [status, log, settings.trials, settings.patches, settings.viewMs, startTrial, goTo]);

  const afterTrial = useCallback(
    (r: { state: EdgeMotionState; record: TrialRecord; done: boolean }) => {
      setShownPatches(patches.current);
      patches.current = null;
      clearCanvas();
      commit(r.state);
      const rec = r.record;
      const next = currentStage(r.state);
      log('trial', {
        trial: r.state.records.length,
        odd: rec.odd + 1,
        answer: rec.answer == null ? null : rec.answer + 1,
        result: rec.result,
        rtMs: rec.rtMs,
        distance: pctOf(rec.distance),
        difference: rec.difference,
        nextDistance: pctOf(next.distance),
        nextDifference: next.difference,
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
          farthest: s.correct ? pctOf(s.farthest) : '—',
          smallestAngle: s.correct ? `${s.smallestDifference}°` : '—',
          medianRtMs: s.correct ? s.medianRtMs : '—',
          topLevel: s.topLevel + 1,
        },
      });
    },
    [finish, goTo, log],
  );

  // The trial clock and the patches, frame by frame.
  useEffect(() => {
    if (status !== 'running') return;
    let frame = 0;
    const speed = slow.current ? REDUCED_MOTION_SPEED : DOT_SPEED;
    const loop = () => {
      const p = phaseRef.current;
      const now = performance.now();
      const elapsed = now - phaseStart.current;
      const st = stateRef.current;
      const trial = currentTrial(st);
      if (p === 'fix' && elapsed >= phaseLength.current && trial) {
        patches.current = createPatches(trial, st.patches, currentStage(st));
        rng.current = seededRng(trial.seed ^ 0x9e3779b9);
        steps.current = 0;
        flushSync(() => goTo('view', st.viewMs));
        dotsOn.current = phaseStart.current;
        drawPatches(canvasRef.current, patches.current);
      } else if (p === 'view' && patches.current) {
        if (elapsed >= phaseLength.current) {
          clearCanvas();
          flushSync(() => goTo('respond'));
        } else {
          const due = Math.min(Math.floor(elapsed / STEP_MS) - steps.current, MAX_CATCH_UP_STEPS);
          for (let i = 0; i < due; i++) stepPatches(patches.current, speed, rng.current);
          steps.current = Math.floor(elapsed / STEP_MS);
          drawPatches(canvasRef.current, patches.current);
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
    (index: number, at: number) => {
      if (statusRef.current !== 'running') return;
      const p = phaseRef.current;
      if (p === 'fix') {
        setNudge((n) => n + 1);
        return;
      }
      if (p !== 'view' && p !== 'respond') return;
      if (index < 0 || index >= stateRef.current.patches) return;
      afterTrial(answer(stateRef.current, index, at - dotsOn.current));
    },
    [afterTrial],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      const d = e.code.startsWith('Numpad') ? e.code.slice(6) : e.key;
      if (!/^[1-9]$/.test(d)) return;
      e.preventDefault();
      onAnswer(Number(d) - 1, eventTime(e));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onAnswer]);

  useEffect(() => {
    const s = summarize(state);
    const stage = currentStage(state);
    setStats([
      { key: 'trial', label: 'Trial', value: `${Math.min(state.records.length + 1, state.trials.length)}/${state.trials.length}` },
      { key: 'distance', label: 'Distance', value: pctOf(stage.distance) },
      { key: 'angle', label: 'Angle', value: `${stage.difference}°` },
      { key: 'accuracy', label: 'Right', value: state.records.length ? `${s.accuracy}%` : '—' },
    ]);
  }, [state, setStats]);

  const trial = currentTrial(state);
  return (
    <Board
      state={state}
      phase={phase}
      trial={trial}
      shownPatches={shownPatches}
      feedback={feedback}
      nudge={nudge}
      slow={slow.current}
      started={status !== 'idle'}
      paused={status === 'paused'}
      won={status === 'finished'}
      canvasRef={canvasRef}
      onAnswer={(i, e) => onAnswer(i, eventTime(e))}
    />
  );
}
