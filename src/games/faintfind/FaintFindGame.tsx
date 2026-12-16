import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { GameProps } from '../../core/games/types';
import { Board, type Feedback } from './Board';
import {
  answer,
  createGame,
  currentTrial,
  fadeAt,
  RESPONSE_LIMIT_MS,
  rerollTrial,
  summarize,
  timeout,
  pct,
  type FaintFindState,
  type Spot,
  type TrialRecord,
} from './engine';
import { clearPatch, drawPatch, shapePatch, type PatchShape } from './patch';
import { STRIPE_PERIOD_PX, type FaintFindSettings } from './settings';
import './faintfind.css';

/** How long the answer stays up before the next trial. */
const FEEDBACK_MS = 700;

/**
 * fix: eyes on the dot · patch: the patch is fading in and out (answers count) · wait: the patch is gone, waiting for
 * an answer · feedback: showing the answer · hold: paused or not started (a pause throws away the trial in progress).
 */
export type Phase = 'hold' | 'fix' | 'patch' | 'wait' | 'feedback' | 'done';

const KEY_SPOTS: Record<string, Spot> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

/** The time of an input event on the performance.now() clock (taken when the key or pointer went down). */
function eventTime(e: { timeStamp: number }): number {
  const t = performance.now();
  return e.timeStamp > 0 && e.timeStamp <= t && t - e.timeStamp < 1000 ? e.timeStamp : t;
}

export function FaintFindGame({ settings, status, log, setStats, finish }: GameProps<FaintFindSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('hold');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [nudge, setNudge] = useState(0);
  const stateRef = useRef<FaintFindState>(state);
  const phaseRef = useRef<Phase>('hold');
  const statusRef = useRef(status);
  statusRef.current = status;
  const phaseStart = useRef(0);
  const phaseLength = useRef(0);
  /** performance.now() when the patch started to appear. */
  const onsetAt = useRef(0);
  const canvases = useRef<Partial<Record<Spot, HTMLCanvasElement | null>>>({});
  const shape = useRef<PatchShape | null>(null);
  const logged = useRef(false);

  const commit = (next: FaintFindState) => {
    stateRef.current = next;
    setState(next);
  };

  const goTo = useCallback((p: Phase, length = 0) => {
    phaseRef.current = p;
    phaseStart.current = performance.now();
    phaseLength.current = length;
    setPhase(p);
  }, []);

  const hidePatch = useCallback(() => {
    for (const c of Object.values(canvases.current)) clearPatch(c);
    shape.current = null;
  }, []);

  const startTrial = useCallback(() => {
    const trial = currentTrial(stateRef.current);
    if (!trial) return;
    setFeedback(null);
    goTo('fix', trial.fixationMs);
  }, [goTo]);

  useEffect(() => {
    if (status === 'running') {
      if (!logged.current) {
        logged.current = true;
        log('trials_created', { stripe: settings.stripe, flashMs: settings.flashMs, reversals: settings.reversals, startContrast: stateRef.current.contrast });
      }
      if (phaseRef.current === 'hold') startTrial();
    } else if (status === 'paused' && phaseRef.current !== 'hold' && phaseRef.current !== 'done') {
      if (phaseRef.current !== 'feedback') commit(rerollTrial(stateRef.current));
      hidePatch();
      setFeedback(null);
      goTo('hold');
    }
  }, [status, log, settings.stripe, settings.flashMs, settings.reversals, startTrial, goTo, hidePatch]);

  const afterTrial = useCallback(
    (r: { state: FaintFindState; record: TrialRecord; done: boolean }) => {
      hidePatch();
      commit(r.state);
      const rec = r.record;
      log('trial', {
        trial: r.state.records.length,
        contrast: rec.contrast,
        spot: rec.spot,
        answer: rec.answer,
        result: rec.result,
        rtMs: rec.rtMs,
        reversal: rec.reversal,
        reversals: r.state.reversals.length,
        nextContrast: r.state.contrast,
      });
      setFeedback({ record: rec, key: r.state.records.length });
      if (!r.done) {
        goTo('feedback', FEEDBACK_MS);
        return;
      }
      goTo('done');
      const s = summarize(r.state);
      log('threshold', { thresholdPct: s.thresholdPct, trials: s.trials, reversals: s.reversals });
      finish({
        result: 'won',
        stats: {
          thresholdPct: s.thresholdPct ?? '—',
          trials: s.trials,
          correct: s.correct,
          accuracy: s.accuracy,
          reversals: s.reversals,
          faintest: s.faintestPct == null ? '—' : pct(s.faintestPct),
        },
      });
    },
    [finish, goTo, log, hidePatch],
  );

  // The trial clock, frame by frame. The patch is redrawn every frame while it fades in and out.
  useEffect(() => {
    if (status !== 'running') return;
    let frame = 0;
    const loop = () => {
      const p = phaseRef.current;
      const now = performance.now();
      const elapsed = now - phaseStart.current;
      const trial = currentTrial(stateRef.current);
      if (p === 'fix' && elapsed >= phaseLength.current && trial) {
        const canvas = canvases.current[trial.spot];
        if (canvas) shape.current = shapePatch(canvas, STRIPE_PERIOD_PX[settings.stripe], trial.orientation, trial.phase);
        flushSync(() => goTo('patch', settings.flashMs));
        onsetAt.current = phaseStart.current;
      } else if (p === 'patch' && trial) {
        const canvas = canvases.current[trial.spot];
        if (elapsed >= phaseLength.current) {
          hidePatch();
          goTo('wait');
        } else if (canvas && shape.current) {
          drawPatch(canvas, shape.current, stateRef.current.contrast, fadeAt(elapsed, settings.flashMs));
        }
      } else if (p === 'wait' && now - onsetAt.current >= RESPONSE_LIMIT_MS) {
        afterTrial(timeout(stateRef.current));
      } else if (p === 'feedback' && elapsed >= phaseLength.current) {
        startTrial();
      }
      if (phaseRef.current !== 'done') frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, goTo, afterTrial, startTrial, hidePatch, settings.stripe, settings.flashMs]);

  const onAnswer = useCallback(
    (spot: Spot, at: number) => {
      if (statusRef.current !== 'running') return;
      const p = phaseRef.current;
      if (p === 'fix') {
        // Before the patch: there's nothing to find yet.
        setNudge((n) => n + 1);
        return;
      }
      if (p !== 'patch' && p !== 'wait') return;
      afterTrial(answer(stateRef.current, spot, at - onsetAt.current));
    },
    [afterTrial],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      const spot = KEY_SPOTS[e.key];
      if (!spot || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      e.preventDefault();
      onAnswer(spot, eventTime(e));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onAnswer]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'trial', label: 'Trial', value: state.records.length + (phaseRef.current === 'done' ? 0 : 1) },
      { key: 'contrast', label: 'Contrast', value: pct(state.contrast) },
      { key: 'reversals', label: 'Reversals', value: `${state.reversals.length}/${state.target}` },
      { key: 'accuracy', label: 'Right', value: state.records.length ? `${s.accuracy}%` : '—' },
    ]);
  }, [state, setStats]);

  const setCanvas = useCallback((spot: Spot, el: HTMLCanvasElement | null) => {
    canvases.current[spot] = el;
  }, []);

  return (
    <Board
      state={state}
      phase={phase}
      feedback={feedback}
      nudge={nudge}
      started={status !== 'idle'}
      paused={status === 'paused'}
      won={status === 'finished'}
      setCanvas={setCanvas}
      onAnswer={(spot, e) => onAnswer(spot, eventTime(e))}
    />
  );
}
