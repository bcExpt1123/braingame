import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { GameProps } from '../../core/games/types';
import { Board, type Feedback } from './Board';
import {
  answer,
  createGame,
  CUE_MS,
  currentTrial,
  GAP_MS,
  RESPONSE_LIMIT_MS,
  rerollFixation,
  summarize,
  timeout,
  type Dir,
  type LookAwayState,
  type TrialRecord,
} from './engine';
import { rulesOf, type LookAwaySettings } from './settings';
import './lookaway.css';

/** How long the answer stays up before the next trial. */
const FEEDBACK_MS = 900;
/**
 * Timed phases end in the frame nearest their length, not the first frame after it: switching when less
 * than half a 60 Hz frame is left makes the arrow's on-screen time average out to the time asked for.
 */
const HALF_FRAME_MS = 8;

/**
 * fix: eyes on the middle · cue: one side flashes · gap: blank · arrow: the arrow is up · mask: the arrow is covered,
 * waiting for an answer · feedback: showing the answer · hold: paused or not started (a pause throws away the
 * trial in progress; it is replayed with a new fixation time).
 */
export type Phase = 'hold' | 'fix' | 'cue' | 'gap' | 'arrow' | 'mask' | 'feedback' | 'done';

const KEY_DIRS: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

/** The time of an input event on the performance.now() clock (taken when the key or pointer went down). */
function eventTime(e: { timeStamp: number }): number {
  const t = performance.now();
  return e.timeStamp > 0 && e.timeStamp <= t && t - e.timeStamp < 1000 ? e.timeStamp : t;
}

export function LookAwayGame({ settings, status, log, setStats, finish }: GameProps<LookAwaySettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('hold');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [nudge, setNudge] = useState(0);
  const stateRef = useRef<LookAwayState>(state);
  const phaseRef = useRef<Phase>('hold');
  const statusRef = useRef(status);
  statusRef.current = status;
  const phaseStart = useRef(0);
  const phaseLength = useRef(0);
  /** performance.now() when the arrow was drawn, and how long it was really up. */
  const arrowOn = useRef(0);
  const shownMs = useRef<number | null>(null);
  const logged = useRef(false);

  const commit = (next: LookAwayState) => {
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
    shownMs.current = null;
    goTo('fix', trial.fixationMs);
  }, [goTo]);

  useEffect(() => {
    if (status === 'running') {
      if (!logged.current) {
        logged.current = true;
        log('trials_created', { trials: settings.trials, mode: settings.mode, startDisplayMs: settings.startDisplayMs });
      }
      if (phaseRef.current === 'hold') startTrial();
    } else if (status === 'paused' && phaseRef.current !== 'hold' && phaseRef.current !== 'done') {
      if (phaseRef.current !== 'feedback') commit(rerollFixation(stateRef.current));
      setFeedback(null);
      goTo('hold');
    }
  }, [status, log, settings.trials, settings.mode, settings.startDisplayMs, startTrial, goTo]);

  const afterTrial = useCallback(
    (r: { state: LookAwayState; record: TrialRecord; done: boolean }) => {
      commit(r.state);
      const rec = r.record;
      log('trial', {
        trial: r.state.records.length,
        rule: rec.rule,
        cueSide: rec.cueSide,
        dir: rec.dir,
        answer: rec.answer,
        result: rec.result,
        rtMs: rec.rtMs,
        displayMs: rec.displayMs,
        shownMs: shownMs.current == null ? null : Math.round(shownMs.current),
        nextDisplayMs: r.state.display[rec.rule],
      });
      setFeedback({ record: rec, key: r.state.records.length });
      if (!r.done) {
        goTo('feedback', FEEDBACK_MS);
        return;
      }
      goTo('done');
      const s = summarize(r.state);
      const dash = (v: number | undefined) => (v == null ? '—' : v);
      finish({
        result: 'won',
        stats: {
          correct: s.correct,
          wrong: s.wrong,
          timeouts: s.timeouts,
          accuracy: s.accuracy,
          correctPoints: s.correctPoints,
          medianRtMs: s.correct ? s.medianRtMs : '—',
          finalTowardMs: dash(s.toward?.finalDisplayMs),
          finalAwayMs: dash(s.away?.finalDisplayMs),
          towardAccuracy: dash(s.toward?.accuracy),
          awayAccuracy: dash(s.away?.accuracy),
        },
      });
    },
    [finish, goTo, log],
  );

  // The trial clock, frame by frame. Each change is committed inside the frame callback, so it is on screen in that frame.
  useEffect(() => {
    if (status !== 'running') return;
    let frame = 0;
    const loop = () => {
      const p = phaseRef.current;
      const now = performance.now();
      const elapsed = now - phaseStart.current;
      const trial = currentTrial(stateRef.current);
      if (p === 'fix' && elapsed >= phaseLength.current) {
        flushSync(() => goTo('cue', CUE_MS));
      } else if (p === 'cue' && elapsed + HALF_FRAME_MS >= phaseLength.current) {
        flushSync(() => goTo('gap', GAP_MS));
      } else if (p === 'gap' && elapsed + HALF_FRAME_MS >= phaseLength.current && trial) {
        flushSync(() => goTo('arrow', stateRef.current.display[trial.rule]));
        arrowOn.current = phaseStart.current;
      } else if (p === 'arrow' && elapsed + HALF_FRAME_MS >= phaseLength.current) {
        flushSync(() => goTo('mask'));
        shownMs.current = phaseStart.current - arrowOn.current;
      } else if (p === 'mask' && now - arrowOn.current >= RESPONSE_LIMIT_MS) {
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
      if (p === 'fix' || p === 'cue' || p === 'gap') {
        // Before the arrow: there's nothing to answer yet.
        setNudge((n) => n + 1);
        return;
      }
      if (p !== 'arrow' && p !== 'mask') return;
      if (p === 'arrow') shownMs.current = at - arrowOn.current;
      afterTrial(answer(stateRef.current, dir, at - arrowOn.current));
    },
    [afterTrial],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      const dir = KEY_DIRS[e.key];
      if (!dir || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      e.preventDefault();
      onAnswer(dir, eventTime(e));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onAnswer]);

  useEffect(() => {
    const s = summarize(state);
    const rules = rulesOf(settings.mode);
    const display = rules.length === 1 ? `${state.display[rules[0]]} ms` : `${state.display.toward} / ${state.display.away}`;
    setStats([
      { key: 'trial', label: 'Trial', value: `${Math.min(state.records.length + 1, state.trials.length)}/${state.trials.length}` },
      { key: 'accuracy', label: 'Right', value: state.records.length ? `${s.accuracy}%` : '—' },
      { key: 'display', label: rules.length === 1 ? 'Display' : 'Toward / away', value: display },
      { key: 'medianRtMs', label: 'Median', value: s.correct ? `${s.medianRtMs} ms` : '—' },
    ]);
  }, [state, settings.mode, setStats]);

  return (
    <Board
      state={state}
      mode={settings.mode}
      trial={currentTrial(state)}
      phase={phase}
      feedback={feedback}
      nudge={nudge}
      started={status !== 'idle'}
      paused={status === 'paused'}
      won={status === 'finished'}
      onAnswer={(dir, e) => onAnswer(dir, eventTime(e))}
    />
  );
}
