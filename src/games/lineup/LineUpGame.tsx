import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { GameProps } from '../../core/games/types';
import { Board, drawLines, type Feedback } from './Board';
import {
  answer,
  createGame,
  currentTrial,
  px,
  RESPONSE_LIMIT_MS,
  rerollTrial,
  summarize,
  timeout,
  type LineUpState,
  type Side,
  type TrialRecord,
} from './engine';
import type { LineUpSettings } from './settings';
import './lineup.css';

/** How long the answer stays up before the next trial. */
const FEEDBACK_MS = 700;
/** A timed display ends in the frame nearest its length (see Look Away). */
const HALF_FRAME_MS = 8;

/**
 * ready: blank · show: the lines are up · respond: the lines are gone (timed display only) ·
 * feedback: showing the answer · hold: paused or not started (a pause replays the trial in progress).
 */
export type Phase = 'hold' | 'ready' | 'show' | 'respond' | 'feedback' | 'done';

const KEY_SIDES: Record<string, Side> = { ArrowLeft: 'left', ArrowRight: 'right' };

/** The time of an input event on the performance.now() clock. */
function eventTime(e: { timeStamp: number }): number {
  const t = performance.now();
  return e.timeStamp > 0 && e.timeStamp <= t && t - e.timeStamp < 1000 ? e.timeStamp : t;
}

export function LineUpGame({ settings, status, log, setStats, finish }: GameProps<LineUpSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('hold');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [nudge, setNudge] = useState(0);
  const stateRef = useRef<LineUpState>(state);
  const phaseRef = useRef<Phase>('hold');
  const statusRef = useRef(status);
  statusRef.current = status;
  const phaseStart = useRef(0);
  const phaseLength = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  /** performance.now() when the lines were drawn. */
  const linesOn = useRef(0);
  const logged = useRef(false);

  const commit = (next: LineUpState) => {
    stateRef.current = next;
    setState(next);
  };

  const goTo = useCallback((p: Phase, length = 0) => {
    phaseRef.current = p;
    phaseStart.current = performance.now();
    phaseLength.current = length;
    setPhase(p);
  }, []);

  const startTrial = useCallback(() => {
    const trial = currentTrial(stateRef.current);
    if (!trial) return;
    setFeedback(null);
    drawLines(canvasRef.current, null);
    goTo('ready', trial.readyMs);
  }, [goTo]);

  useEffect(() => {
    if (status === 'running') {
      if (!logged.current) {
        logged.current = true;
        log('trials_created', { trials: settings.trials, displayMs: settings.displayMs, dpr: Math.round((window.devicePixelRatio || 1) * 100) / 100 });
      }
      if (phaseRef.current === 'hold') startTrial();
    } else if (status === 'paused' && phaseRef.current !== 'hold' && phaseRef.current !== 'done') {
      if (phaseRef.current !== 'feedback') commit(rerollTrial(stateRef.current));
      setFeedback(null);
      drawLines(canvasRef.current, null);
      goTo('hold');
    }
  }, [status, log, settings.trials, settings.displayMs, startTrial, goTo]);

  const afterTrial = useCallback(
    (r: { state: LineUpState; record: TrialRecord; done: boolean }) => {
      drawLines(canvasRef.current, null);
      commit(r.state);
      const rec = r.record;
      log('trial', {
        trial: r.state.records.length,
        side: rec.side,
        answer: rec.answer,
        result: rec.result,
        rtMs: rec.rtMs,
        offset: rec.offset,
        gap: rec.gap,
        nextOffset: r.state.offset,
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
          thresholdPx: s.threshold,
          bestPx: s.correct ? s.bestOffset : '—',
          medianRtMs: s.correct ? s.medianRtMs : '—',
          reversals: s.reversals,
        },
      });
    },
    [finish, goTo, log],
  );

  // The trial clock, frame by frame. The lines are drawn and cleared inside the frame callback.
  useEffect(() => {
    if (status !== 'running') return;
    let frame = 0;
    const loop = () => {
      const p = phaseRef.current;
      const now = performance.now();
      const elapsed = now - phaseStart.current;
      const trial = currentTrial(stateRef.current);
      if (p === 'ready' && elapsed >= phaseLength.current && trial) {
        drawLines(canvasRef.current, { trial, offset: stateRef.current.offset });
        flushSync(() => goTo('show', settings.displayMs));
        linesOn.current = phaseStart.current;
      } else if (p === 'show' && settings.displayMs > 0 && elapsed + HALF_FRAME_MS >= phaseLength.current) {
        drawLines(canvasRef.current, null);
        flushSync(() => goTo('respond'));
      } else if (p === 'respond' && now - linesOn.current >= RESPONSE_LIMIT_MS) {
        afterTrial(timeout(stateRef.current));
      } else if (p === 'feedback' && elapsed >= phaseLength.current) {
        startTrial();
      }
      if (phaseRef.current !== 'done') frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, settings.displayMs, goTo, afterTrial, startTrial]);

  // Redraw the lines if the canvas is resized while they are up.
  const redraw = useCallback(() => {
    const trial = currentTrial(stateRef.current);
    drawLines(canvasRef.current, phaseRef.current === 'show' && trial ? { trial, offset: stateRef.current.offset } : null);
  }, []);

  const onAnswer = useCallback(
    (side: Side, at: number) => {
      if (statusRef.current !== 'running') return;
      const p = phaseRef.current;
      if (p === 'ready') {
        setNudge((n) => n + 1);
        return;
      }
      if (p !== 'show' && p !== 'respond') return;
      afterTrial(answer(stateRef.current, side, at - linesOn.current));
    },
    [afterTrial],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      const side = KEY_SIDES[e.key];
      if (!side || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      e.preventDefault();
      onAnswer(side, eventTime(e));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onAnswer]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'trial', label: 'Trial', value: `${Math.min(state.records.length + 1, state.trials.length)}/${state.trials.length}` },
      { key: 'offset', label: 'Shift', value: px(state.offset) },
      { key: 'accuracy', label: 'Right', value: state.records.length ? `${s.accuracy}%` : '—' },
    ]);
  }, [state, setStats]);

  return (
    <Board
      state={state}
      displayMs={settings.displayMs}
      phase={phase}
      feedback={feedback}
      nudge={nudge}
      started={status !== 'idle'}
      paused={status === 'paused'}
      won={status === 'finished'}
      canvasRef={canvasRef}
      onResize={redraw}
      onAnswer={(side, e) => onAnswer(side, eventTime(e))}
    />
  );
}
