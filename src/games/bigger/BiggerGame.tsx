import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Flash } from './Board';
import { answer, createGame, currentStreak, pairText, summarize, type Answer, type BiggerState, type Choice } from './engine';
import type { BiggerSettings } from './settings';
import './bigger.css';

const KEY_CHOICES: Record<string, Choice> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'equal', '=': 'equal' };

export function BiggerGame({ settings, status, log, setStats, finish }: GameProps<BiggerSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [flash, setFlash] = useState<Flash | null>(null);
  const [last, setLast] = useState<Answer | null>(null);
  const durationMs = settings.durationSec * 1000;
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const stateRef = useRef<BiggerState>(state);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  /** Round start and when the current pair appeared, on the pausable clock. */
  const startedAt = useRef<number | null>(null);
  const shownAt = useRef(0);
  const over = useRef(false);

  useEffect(() => {
    if (status === 'running' && startedAt.current == null) {
      startedAt.current = now();
      shownAt.current = startedAt.current;
      log('round_started', {
        ops: settings.ops,
        range: settings.range,
        durationSec: settings.durationSec,
        allowEqual: settings.allowEqual,
        first: pairText(stateRef.current.pair),
      });
    }
  }, [status, now, log, settings.ops, settings.range, settings.durationSec, settings.allowEqual]);

  const endRound = useCallback(() => {
    if (over.current) return;
    over.current = true;
    setRemainingMs(0);
    const s = summarize(stateRef.current.answers, settings.durationSec);
    log('time_up', { answered: s.answered, correct: s.correct, wrong: s.wrong });
    finish({
      result: 'won',
      stats: {
        correct: s.correct,
        wrong: s.wrong,
        accuracy: s.accuracy,
        perMinute: s.perMinute,
        medianRtMs: s.correct ? s.medianRtMs : '—',
        bestStreak: s.bestStreak,
        streakBonuses: s.streakBonuses,
      },
    });
  }, [finish, log, settings.durationSec]);

  // Countdown on the pausable clock, so pausing freezes the time left.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (over.current || startedAt.current == null) return;
      const left = Math.max(0, durationMs - (now() - startedAt.current));
      setRemainingMs(left);
      if (left <= 0) endRound();
    };
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [status, now, durationMs, endRound]);

  useEffect(() => {
    const s = summarize(state.answers, settings.durationSec);
    setStats([
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'wrong', label: 'Wrong', value: s.wrong },
      { key: 'streak', label: 'Streak', value: currentStreak(state.answers) },
      { key: 'medianRtMs', label: 'Median', value: s.correct ? `${(s.medianRtMs / 1000).toFixed(1)} s` : '—' },
    ]);
  }, [state, setStats, settings.durationSec]);

  const onAnswer = useCallback(
    (choice: Choice) => {
      if (statusRef.current !== 'running' || over.current || startedAt.current == null) return;
      const t = now();
      if (t - startedAt.current >= durationMs) return endRound();
      const r = answer(stateRef.current, choice, t - shownAt.current);
      if (!r.answer) return;
      shownAt.current = t;
      stateRef.current = r.state;
      setState(r.state);
      setLast(r.answer);
      setFlash({ kind: r.answer.correct ? 'correct' : 'wrong', key: performance.now() });
      log('answer', {
        n: r.state.answers.length,
        pair: r.answer.text,
        values: r.answer.values,
        expected: r.answer.expected,
        given: r.answer.given,
        correct: r.answer.correct,
        rtMs: r.answer.rtMs,
        streak: currentStreak(r.state.answers),
      });
    },
    [durationMs, endRound, log, now],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('input, select, textarea')) return;
      const choice = KEY_CHOICES[e.key];
      if (!choice) return;
      e.preventDefault();
      onAnswer(choice);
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
      flash={flash}
      last={last}
      timeLeft={remainingMs / durationMs}
      secondsLeft={Math.ceil(remainingMs / 1000)}
      streak={currentStreak(state.answers)}
      summary={won ? summarize(state.answers, settings.durationSec) : null}
      onAnswer={onAnswer}
    />
  );
}
