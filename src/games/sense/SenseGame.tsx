import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Flash } from './Board';
import { answer, createGame, isDone, summarize, type SenseState } from './engine';
import { GAP_MS, START_MS, type SenseSettings } from './settings';
import './sense.css';

const TICK_MS = 10;

export function SenseGame({ settings, status, log, setStats, finish }: GameProps<SenseSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  /** False during the short blank before each sentence; answers are ignored then. */
  const [shown, setShown] = useState(false);
  const [flash, setFlash] = useState<Flash | null>(null);
  const durationMs = settings.durationSec * 1000;
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const stateRef = useRef<SenseState>(state);
  const shownRef = useRef(false);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const startedAt = useRef<number | null>(null);
  /** When the sentence on screen appeared, or the blank before it began, on the pausable clock. */
  const phaseStart = useRef(0);
  const over = useRef(false);

  useEffect(() => {
    if (status === 'running' && startedAt.current == null) {
      startedAt.current = now();
      phaseStart.current = startedAt.current;
      log('round_started', { durationSec: settings.durationSec, length: settings.length });
    }
  }, [status, now, log, settings]);

  const endRound = useCallback(() => {
    if (over.current) return;
    over.current = true;
    setRemainingMs(0);
    const s = summarize(stateRef.current.answers, settings.durationSec);
    log('time_up', { answered: s.answered, correct: s.correct, wrong: s.wrong, wordsPerMinute: s.wordsPerMinute, allRead: isDone(stateRef.current) });
    finish({
      result: 'won',
      stats: {
        correct: s.correct,
        wrong: s.wrong,
        accuracy: s.accuracy,
        perMinute: s.perMinute,
        wordsPerMinute: s.wordsPerMinute,
        medianRtMs: s.medianRtMs || '—',
        bestStreak: s.bestStreak,
      },
    });
  }, [finish, log, settings.durationSec]);

  // Countdown and blank → sentence, on the pausable clock so pausing freezes both.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (over.current || startedAt.current == null) return;
      const t = now();
      const left = Math.max(0, durationMs - (t - startedAt.current));
      setRemainingMs(left);
      if (left <= 0) return endRound();
      const blankMs = stateRef.current.answers.length === 0 ? START_MS : GAP_MS;
      if (!shownRef.current && t - phaseStart.current >= blankMs) {
        shownRef.current = true;
        phaseStart.current = t;
        setShown(true);
      }
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, durationMs, endRound]);

  useEffect(() => {
    const s = summarize(state.answers, settings.durationSec);
    setStats([
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'wrong', label: 'Wrong', value: s.wrong },
      { key: 'accuracy', label: 'Accuracy', value: s.answered ? `${s.accuracy}%` : '—' },
      { key: 'medianRtMs', label: 'Median', value: s.medianRtMs ? `${s.medianRtMs} ms` : '—' },
    ]);
  }, [state, setStats, settings.durationSec]);

  const onAnswer = useCallback(
    (yes: boolean) => {
      if (statusRef.current !== 'running' || over.current || startedAt.current == null || !shownRef.current) return;
      const t = now();
      if (t - startedAt.current >= durationMs) return endRound();
      const r = answer(stateRef.current, yes, t - phaseStart.current);
      stateRef.current = r.state;
      shownRef.current = false;
      phaseStart.current = t;
      setState(r.state);
      setShown(false);
      setFlash({ kind: r.answer.correct ? 'correct' : 'wrong', key: performance.now() });
      log('answer', { n: r.state.answers.length, ...r.answer });
      // Every sentence of this length has been read: end early rather than repeat one.
      if (isDone(r.state)) endRound();
    },
    [durationMs, endRound, log, now],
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

  const won = status === 'finished';
  return (
    <Board
      state={state}
      shown={shown}
      started={status !== 'idle' && status !== 'stopped'}
      won={won}
      flash={flash}
      timeLeft={remainingMs / durationMs}
      secondsLeft={Math.ceil(remainingMs / 1000)}
      summary={won ? summarize(state.answers, settings.durationSec) : null}
      onAnswer={onAnswer}
    />
  );
}
