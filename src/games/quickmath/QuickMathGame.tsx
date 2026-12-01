import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Flash, type KeyId } from './Board';
import { createGame, currentLevel, currentStreak, isSolved, problemText, submit, summarize } from './engine';
import type { QuickMathSettings } from './settings';
import './quickmath.css';

/** Longest answer that can be typed. */
const MAX_DIGITS = 6;

export function QuickMathGame({ settings, status, log, setStats, finish }: GameProps<QuickMathSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [entry, setEntry] = useState('');
  const [flash, setFlash] = useState<Flash | null>(null);
  const durationMs = settings.durationSec * 1000;
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const stateRef = useRef(state);
  const entryRef = useRef(entry);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  /** Round start and when the current problem appeared (pausable clock). */
  const startedAt = useRef<number | null>(null);
  const shownAt = useRef<number | null>(null);
  const over = useRef(false);

  useEffect(() => {
    if (status === 'running' && startedAt.current == null) {
      startedAt.current = now();
      shownAt.current = startedAt.current;
      log('round_started', { mode: settings.mode, durationSec: settings.durationSec, startLevel: settings.startLevel, first: problemText(state.problem) });
    }
  }, [status, log, now, settings, state.problem]);

  const setTyped = (value: string) => {
    entryRef.current = value;
    setEntry(value);
  };

  const endRound = useCallback(() => {
    if (over.current) return;
    over.current = true;
    const s = summarize(stateRef.current.answers, settings.durationSec);
    log('time_up', { correct: s.correct, errors: s.errors, perMinute: s.perMinute });
    finish({
      result: 'won',
      stats: {
        correct: s.correct,
        errors: s.errors,
        accuracy: s.accuracy,
        perMinute: s.perMinute,
        meanRtMs: s.meanRtMs,
        bestStreak: s.bestStreak,
        streakBonuses: s.streakBonuses,
        levelSum: s.levelSum,
        maxLevel: s.maxLevel,
      },
    });
  }, [finish, log, settings.durationSec]);

  // Countdown: reads the pausable clock, so pausing freezes the time left.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (startedAt.current == null) return;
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
      { key: 'correct', label: 'Correct', value: s.correct },
      { key: 'errors', label: 'Errors', value: s.errors },
      { key: 'level', label: 'Level', value: currentLevel(state) },
      { key: 'bestStreak', label: 'Best streak', value: s.bestStreak },
    ]);
  }, [state, setStats, settings.durationSec]);

  const commit = useCallback(
    (value: string) => {
      const t = now();
      const prev = stateRef.current;
      const r = submit(prev, Number(value), t - (shownAt.current ?? t));
      if (r.outcome === 'ignored' || !r.answer) return;
      shownAt.current = t;
      stateRef.current = r.state;
      setState(r.state);
      setTyped('');
      setFlash({ kind: r.answer.correct ? 'hit' : 'miss', key: performance.now() });
      log('answer', {
        n: r.state.answers.length,
        problem: r.answer.text,
        expected: r.answer.expected,
        given: r.answer.given,
        correct: r.answer.correct,
        rtMs: r.answer.rtMs,
        level: r.answer.level,
        streak: currentStreak(r.state.answers),
      });
      if (r.levelUp) log('level_up', { level: currentLevel(r.state) });
    },
    [log, now],
  );

  const onKey = useCallback(
    (key: KeyId) => {
      if (statusRef.current !== 'running' || over.current) return;
      const typed = entryRef.current;
      if (key === 'back') return setTyped(typed.slice(0, -1));
      if (key === 'enter') {
        if (typed !== '') commit(typed);
        return;
      }
      const next = typed === '0' ? key : (typed + key).slice(0, MAX_DIGITS);
      // A right answer is taken straight away; a wrong one waits for Enter so it can still be fixed.
      if (isSolved(stateRef.current, next)) commit(next);
      else setTyped(next);
    },
    [commit],
  );

  // Physical keyboard: digits (top row or numpad), Backspace, Enter.
  useEffect(() => {
    if (status !== 'running') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea')) return;
      let key: KeyId | null = null;
      if (/^[0-9]$/.test(e.key)) key = e.key as KeyId;
      else if (e.key === 'Backspace' || e.key === 'Delete') key = 'back';
      else if (e.key === 'Enter') key = 'enter';
      if (!key || (e.repeat && key !== 'back')) return;
      // Also keeps Enter from clicking a focused control button (e.g. Pause) while you answer.
      e.preventDefault();
      onKey(key);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status, onKey]);

  const won = status === 'finished';
  return (
    <Board
      problem={state.problem}
      entry={entry}
      timeLeft={remainingMs / durationMs}
      secondsLeft={Math.ceil(remainingMs / 1000)}
      level={currentLevel(state)}
      streak={currentStreak(state.answers)}
      started={status !== 'idle'}
      won={won}
      correct={state.answers.filter((a) => a.correct).length}
      flash={flash}
      onKey={onKey}
    />
  );
}
