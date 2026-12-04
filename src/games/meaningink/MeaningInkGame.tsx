import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Flash, type Phase } from './Board';
import { answer, colorLabel, createGame, currentStreak, currentTrial, multiplierFor, summarize, type MeaningInkState } from './engine';
import { GAP_MS, type MeaningInkSettings } from './settings';
import './meaningink.css';

const TICK_MS = 10;

export function MeaningInkGame({ settings, status, log, setStats, finish }: GameProps<MeaningInkSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('stim');
  const [flash, setFlash] = useState<Flash | null>(null);
  const durationMs = settings.durationSec * 1000;
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const stateRef = useRef<MeaningInkState>(state);
  const phaseRef = useRef<Phase>('stim');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const startedAt = useRef<number | null>(null);
  /** Start of the current phase on the pausable clock. */
  const phaseStart = useRef(0);
  const over = useRef(false);

  const goTo = useCallback((p: Phase, at: number) => {
    phaseRef.current = p;
    phaseStart.current = at;
    setPhase(p);
  }, []);

  useEffect(() => {
    if (status === 'running' && startedAt.current == null) {
      startedAt.current = now();
      phaseStart.current = startedAt.current;
      log('round_started', { durationSec: settings.durationSec, colors: settings.colors, conflictPct: settings.conflictPct });
    }
  }, [status, now, log, settings.durationSec, settings.colors, settings.conflictPct]);

  const endRound = useCallback(() => {
    if (over.current) return;
    over.current = true;
    setRemainingMs(0);
    const s = summarize(stateRef.current.answers, settings.durationSec);
    log('time_up', { answered: s.answered, correct: s.correct, wrong: s.wrong, conflictCostMs: s.conflictCostMs });
    finish({
      result: 'won',
      stats: {
        correct: s.correct,
        wrong: s.wrong,
        accuracy: s.accuracy,
        perMinute: s.perMinute,
        medianRtMs: s.correct ? s.medianRtMs : '—',
        conflictCostMs: s.conflictCostMs ?? '—',
        conflictAccuracy: s.conflictAccuracy ?? '—',
        bestStreak: s.bestStreak,
        topMultiplier: s.topMultiplier,
        points: s.points,
      },
    });
  }, [finish, log, settings.durationSec]);

  // Countdown and gap → card, on the pausable clock so pausing freezes them.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (over.current || startedAt.current == null) return;
      const t = now();
      const left = Math.max(0, durationMs - (t - startedAt.current));
      setRemainingMs(left);
      if (left <= 0) return endRound();
      if (phaseRef.current === 'gap' && t - phaseStart.current >= GAP_MS) goTo('stim', t);
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, durationMs, endRound, goTo]);

  useEffect(() => {
    const s = summarize(state.answers, settings.durationSec);
    setStats([
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'wrong', label: 'Wrong', value: s.wrong },
      { key: 'streak', label: 'Streak', value: currentStreak(state.answers) },
      { key: 'medianRtMs', label: 'Median', value: s.correct ? `${s.medianRtMs} ms` : '—' },
    ]);
  }, [state, setStats, settings.durationSec]);

  const onAnswer = useCallback(
    (saidYes: boolean) => {
      if (statusRef.current !== 'running' || over.current || phaseRef.current !== 'stim') return;
      const t = now();
      if (startedAt.current != null && t - startedAt.current >= durationMs) return endRound();
      const prev = stateRef.current;
      const trial = currentTrial(prev);
      const r = answer(prev, saidYes, t - phaseStart.current);
      stateRef.current = r.state;
      setState(r.state);
      log('answer', {
        n: r.state.answers.length,
        left: colorLabel(trial.left),
        word: colorLabel(trial.word),
        ink: colorLabel(trial.ink),
        match: r.answer.match,
        conflict: r.answer.conflict,
        said: r.answer.said,
        correct: r.answer.correct,
        rtMs: r.answer.rtMs,
        multiplier: r.answer.multiplier,
      });
      setFlash({ kind: r.answer.correct ? 'correct' : 'wrong', key: performance.now() });
      goTo('gap', t);
    },
    [durationMs, endRound, goTo, log, now],
  );

  // ← no, → yes.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea')) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      onAnswer(e.key === 'ArrowRight');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onAnswer]);

  const started = status !== 'idle' && status !== 'stopped';
  const won = status === 'finished';
  return (
    <Board
      state={state}
      phase={phase}
      started={started}
      won={won}
      flash={flash}
      timeLeft={remainingMs / durationMs}
      secondsLeft={Math.ceil(remainingMs / 1000)}
      multiplier={multiplierFor(currentStreak(state.answers))}
      summary={won ? summarize(state.answers, settings.durationSec) : null}
      onAnswer={onAnswer}
    />
  );
}
