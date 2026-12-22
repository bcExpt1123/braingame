import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { multiplierFor } from '../samelast/engine';
import { SYMBOLS } from '../samelast/symbols';
import { Board, type Flash, type Phase } from './Board';
import { answer, createGame, currentPair, currentStreak, placeName, summarize, type SamePlaceState } from './engine';
import { FIRST_MS, FLASH_MS, GAP_MS, type SamePlaceSettings } from './settings';
import './sameplace.css';

const TICK_MS = 10;

export function SamePlaceGame({ settings, status, log, setStats, finish }: GameProps<SamePlaceSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('first');
  const [flash, setFlash] = useState<Flash | null>(null);
  const durationMs = settings.durationSec * 1000;
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const stateRef = useRef<SamePlaceState>(state);
  const phaseRef = useRef<Phase>('first');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const startedAt = useRef<number | null>(null);
  /** Start of the current phase on the pausable clock. */
  const phaseStart = useRef(0);
  /** When the shape to answer came up. */
  const shownAt = useRef(0);
  const over = useRef(false);

  const goTo = useCallback((p: Phase, at: number) => {
    phaseRef.current = p;
    phaseStart.current = at;
    if (p === 'show') shownAt.current = at;
    setPhase(p);
  }, []);

  useEffect(() => {
    if (status === 'running' && startedAt.current == null) {
      startedAt.current = now();
      phaseStart.current = startedAt.current;
      const first = stateRef.current.items[0];
      log('round_started', {
        durationSec: settings.durationSec,
        grid: settings.grid,
        distractors: settings.distractors,
        first: `${SYMBOLS[first.shape].name} at ${placeName(first.place, settings.grid)}`,
      });
    }
  }, [status, now, log, settings.durationSec, settings.grid, settings.distractors]);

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
        topMultiplier: s.topMultiplier,
        points: s.points,
        ...(settings.distractors && { conflictMs: s.conflictMs || '—', agreeMs: s.agreeMs || '—' }),
      },
    });
  }, [finish, log, settings.durationSec, settings.distractors]);

  // Countdown and first → gap → show → wait, all on the pausable clock so pausing freezes them.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (over.current || startedAt.current == null) return;
      const t = now();
      const left = Math.max(0, durationMs - (t - startedAt.current));
      setRemainingMs(left);
      if (left <= 0) return endRound();
      const elapsed = t - phaseStart.current;
      if (phaseRef.current === 'first' && elapsed >= FIRST_MS) goTo('gap', t);
      else if (phaseRef.current === 'gap' && elapsed >= GAP_MS) goTo('show', t);
      // The flash is over; the answer is still open.
      else if (phaseRef.current === 'show' && elapsed >= FLASH_MS) goTo('wait', t);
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
    (saidSame: boolean) => {
      // Only once there is a shape to compare: not during the first one or the gap.
      if (statusRef.current !== 'running' || over.current || (phaseRef.current !== 'show' && phaseRef.current !== 'wait')) return;
      const t = now();
      if (startedAt.current != null && t - startedAt.current >= durationMs) return endRound();
      const prev = stateRef.current;
      const pair = currentPair(prev);
      const r = answer(prev, saidSame, t - shownAt.current);
      stateRef.current = r.state;
      setState(r.state);
      log('answer', {
        n: r.state.answers.length,
        shape: SYMBOLS[pair.current.shape].name,
        place: placeName(pair.current.place, settings.grid),
        prevShape: SYMBOLS[pair.prev.shape].name,
        prevPlace: placeName(pair.prev.place, settings.grid),
        same: r.answer.same,
        said: r.answer.said,
        correct: r.answer.correct,
        conflict: r.answer.conflict,
        rtMs: r.answer.rtMs,
        multiplier: r.answer.multiplier,
      });
      setFlash({ kind: r.answer.correct ? 'correct' : 'wrong', key: performance.now() });
      goTo('gap', t);
    },
    [durationMs, endRound, goTo, log, now, settings.grid],
  );

  // ← different spot, → same spot.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return;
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
      phase={phase}
      started={status !== 'idle' && status !== 'stopped'}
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
