import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board } from './Board';
import { answer, createGame, summarize, type TwinWordsState } from './engine';
import type { TwinWordsSettings } from './settings';
import './twinwords.css';

const TICK_MS = 50;

export function TwinWordsGame({ settings, status, log, setStats, finish }: GameProps<TwinWordsSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const durationMs = settings.durationSec * 1000;
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const stateRef = useRef<TwinWordsState>(state);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const startedAt = useRef<number | null>(null);
  /** When the current row became the one to answer, on the pausable clock. */
  const rowStart = useRef(0);
  const over = useRef(false);

  useEffect(() => {
    if (status === 'running' && startedAt.current == null) {
      startedAt.current = now();
      rowStart.current = startedAt.current;
      log('round_started', { durationSec: settings.durationSec, content: settings.content, length: settings.length });
    }
  }, [status, now, log, settings]);

  const endRound = useCallback(() => {
    if (over.current) return;
    over.current = true;
    setRemainingMs(0);
    const s = summarize(stateRef.current, settings.durationSec);
    log('time_up', { answered: s.answered, correct: s.correct, wrong: s.wrong, missed: s.missed, falseAlarms: s.falseAlarms });
    finish({
      result: 'won',
      stats: {
        correct: s.correct,
        wrong: s.wrong,
        accuracy: s.accuracy,
        perMinute: s.perMinute,
        medianRtMs: s.correct ? s.medianRtMs : '—',
        bestStreak: s.bestStreak,
        missed: s.missed,
        falseAlarms: s.falseAlarms,
      },
    });
  }, [finish, log, settings.durationSec]);

  // Countdown on the pausable clock, so pausing freezes it.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (over.current || startedAt.current == null) return;
      const left = Math.max(0, durationMs - (now() - startedAt.current));
      setRemainingMs(left);
      if (left <= 0) endRound();
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, durationMs, endRound]);

  useEffect(() => {
    const s = summarize(state, settings.durationSec);
    setStats([
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'wrong', label: 'Wrong', value: s.wrong },
      { key: 'accuracy', label: 'Accuracy', value: s.answered ? `${s.accuracy}%` : '—' },
      { key: 'medianRtMs', label: 'Median', value: s.correct ? `${s.medianRtMs} ms` : '—' },
    ]);
  }, [state, setStats, settings.durationSec]);

  const onAnswer = useCallback(
    (saidSame: boolean) => {
      if (statusRef.current !== 'running' || over.current || startedAt.current == null) return;
      const t = now();
      if (t - startedAt.current >= durationMs) return endRound();
      const r = answer(stateRef.current, settings, saidSame, t - rowStart.current);
      stateRef.current = r.state;
      rowStart.current = t;
      setState(r.state);
      log('answer', { n: r.state.answers.length, ...r.row, ...r.answer });
    },
    [durationMs, endRound, log, now, settings],
  );

  // ← different, → same.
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
      started={status !== 'idle' && status !== 'stopped'}
      won={won}
      timeLeft={remainingMs / durationMs}
      secondsLeft={Math.ceil(remainingMs / 1000)}
      summary={won ? summarize(state, settings.durationSec) : null}
      onAnswer={onAnswer}
    />
  );
}
