import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { Board, type Phase } from './Board';
import { answer, createGame, isDone, PICK_LIMIT_MS, redeal, summarize, type BirdWatchState, type Trial, type TrialRecord } from './engine';
import type { BirdWatchSettings } from './settings';
import './birdwatch.css';

const READY_MS = 800;
const MASK_MS = 150;
const FEEDBACK_MS = 1100;
const FEEDBACK_MISS_MS = 1800;

export function BirdWatchGame({ settings, status, log, setStats, finish }: GameProps<BirdWatchSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('idle');
  const [last, setLast] = useState<TrialRecord | null>(null);
  const [shown, setShown] = useState<Trial | null>(null);
  const [timeLeft, setTimeLeft] = useState(1);
  const stateRef = useRef<BirdWatchState>(state);
  const phaseRef = useRef<Phase>('idle');
  const phaseAt = useRef(0);
  const phaseLen = useRef(0);
  const logged = useRef(false);

  const goTo = useCallback((p: Phase, length = 0) => {
    phaseRef.current = p;
    phaseAt.current = performance.now();
    phaseLen.current = length;
    setPhase(p);
  }, []);

  // A pause replays the trial from the fixation cross with a new flock (the same one would get a second look).
  useEffect(() => {
    if (status === 'running') {
      if (!logged.current) {
        logged.current = true;
        log('round_started', { birds: settings.birds, startMs: settings.startMs, trials: settings.trials });
      }
      if (phaseRef.current === 'idle' || phaseRef.current === 'hold') goTo('ready', READY_MS);
    } else if (status === 'paused' && ['ready', 'flash', 'mask', 'pick'].includes(phaseRef.current)) {
      const next = redeal(stateRef.current);
      stateRef.current = next;
      setState(next);
      goTo('hold');
    }
  }, [status, log, settings.birds, settings.startMs, settings.trials, goTo]);

  const onAnswer = useCallback(
    (cell: number | null) => {
      if (phaseRef.current !== 'pick') return;
      const prev = stateRef.current;
      const r = answer(prev, cell, Math.min(PICK_LIMIT_MS, performance.now() - phaseAt.current));
      stateRef.current = r.state;
      setState(r.state);
      setLast(r.record);
      setShown(prev.trial);
      const rec = r.record;
      log('spot', { n: r.state.records.length, flashMs: rec.flashMs, feature: rec.feature, correct: rec.correct, timedOut: rec.given == null, rtMs: rec.rtMs, points: rec.points });
      if (r.done) {
        goTo('done');
        const s = summarize(r.state);
        log('finished', { correct: s.correct, trials: r.state.records.length, finalFlashMs: s.finalFlashMs, bestFlashMs: s.bestFlashMs });
        finish({
          result: 'won',
          stats: { correct: s.correct, wrong: s.wrong, timeouts: s.timeouts, accuracy: s.accuracy, points: s.points, bestFlashMs: s.bestFlashMs || '—', finalFlashMs: s.finalFlashMs, medianRtMs: s.correct ? s.medianRtMs : '—' },
        });
        return;
      }
      goTo('feedback', rec.correct ? FEEDBACK_MS : FEEDBACK_MISS_MS);
    },
    [finish, goTo, log],
  );

  // Frame-timed loop so short flashes are as exact as the screen allows.
  useEffect(() => {
    if (status !== 'running') return;
    let raf = 0;
    const tick = () => {
      const p = phaseRef.current;
      const elapsed = performance.now() - phaseAt.current;
      if (p === 'ready' && elapsed >= phaseLen.current) goTo('flash', stateRef.current.trial.flashMs);
      else if (p === 'flash' && elapsed >= phaseLen.current) goTo('mask', MASK_MS);
      else if (p === 'mask' && elapsed >= phaseLen.current) {
        setTimeLeft(1);
        goTo('pick', PICK_LIMIT_MS);
      } else if (p === 'pick') {
        setTimeLeft(Math.max(0, 1 - elapsed / PICK_LIMIT_MS));
        if (elapsed >= PICK_LIMIT_MS) onAnswer(null);
      } else if (p === 'feedback' && elapsed >= phaseLen.current && !isDone(stateRef.current)) {
        setShown(null);
        goTo('ready', READY_MS);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [status, goTo, onAnswer]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'trial', label: 'Trial', value: `${Math.min(state.records.length + 1, settings.trials)}/${settings.trials}` },
      { key: 'correct', label: 'Spotted', value: s.correct },
      { key: 'flash', label: 'Flash', value: `${state.flashMs} ms` },
      { key: 'best', label: 'Best', value: s.bestFlashMs ? `${s.bestFlashMs} ms` : '—' },
    ]);
  }, [state, setStats, settings.trials]);

  return <Board state={state} phase={phase} last={last} shown={phase === 'done' ? state.trial : shown} timeLeft={timeLeft} onPick={onAnswer} />;
}
