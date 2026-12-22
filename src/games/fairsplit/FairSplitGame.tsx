import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { answer, createGame, currentBoard, isDone, summarize, type BoardRecord, type Choice, type FairSplitState } from './engine';
import type { FairSplitSettings } from './settings';
import './fairsplit.css';

/** How long the counts stay up after an answer. */
const FEEDBACK_MS = 900;
const KEY_CHOICES: Record<string, Choice> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'even', '=': 'even' };

export function FairSplitGame({ settings, status, log, setStats, finish }: GameProps<FairSplitSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('show');
  const [last, setLast] = useState<BoardRecord | null>(null);
  const [timeLeft, setTimeLeft] = useState(1);
  const stateRef = useRef<FairSplitState>(state);
  const phaseRef = useRef<Phase>('show');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  /** When the current phase began, on the pausable clock (null before Start). */
  const phaseAt = useRef<number | null>(null);

  const goTo = useCallback(
    (p: Phase) => {
      phaseRef.current = p;
      phaseAt.current = now();
      setPhase(p);
    },
    [now],
  );

  const logBoard = useCallback(
    (s: FairSplitState) => {
      const b = currentBoard(s);
      if (b) log('board_shown', { n: s.records.length + 1, dots: b.dots.length, tiltDeg: b.line.tiltDeg, offset: Math.round((b.line.cx - 50) * 10) / 10 });
    },
    [log],
  );

  useEffect(() => {
    if (status === 'running' && phaseAt.current == null) {
      phaseAt.current = now();
      log('round_started', { dots: settings.dots, closeness: settings.closeness, rounds: settings.rounds, itemSec: settings.itemSec });
      logBoard(stateRef.current);
    }
  }, [status, now, log, logBoard, settings.dots, settings.closeness, settings.rounds, settings.itemSec]);

  const submit = useCallback(
    (given: Choice | null) => {
      if (phaseRef.current !== 'show' || phaseAt.current == null) return;
      const r = answer(stateRef.current, given, now() - phaseAt.current);
      if (!r) return;
      stateRef.current = r.state;
      setState(r.state);
      setLast(r.record);
      const rec = r.record;
      log('answer', { n: r.state.records.length, left: rec.left, right: rec.right, expected: rec.answer, given: rec.given, correct: rec.correct, rtMs: rec.rtMs, speedBonus: rec.speedBonus });
      goTo('feedback');
    },
    [goTo, log, now],
  );

  const endGame = useCallback(() => {
    goTo('done');
    const s = summarize(stateRef.current);
    log('finished', { correct: s.correct, wrong: s.wrong, timeouts: s.timeouts, evenRight: s.evenRight, evenTotal: s.evenTotal });
    finish({
      result: 'won',
      stats: {
        correct: s.correct,
        wrong: s.wrong,
        timeouts: s.timeouts,
        accuracy: s.accuracy,
        speedBonus: s.speedBonus,
        medianRtMs: s.correct ? s.medianRtMs : '—',
        evenBoards: `${s.evenRight}/${s.evenTotal}`,
      },
    });
  }, [finish, goTo, log]);

  // One clock for the time limit and the feedback pause; it reads the pausable clock, so Pause freezes both.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (phaseAt.current == null) return;
      const elapsed = now() - phaseAt.current;
      const p = phaseRef.current;
      if (p === 'show') {
        setTimeLeft(Math.max(0, 1 - elapsed / stateRef.current.itemMs));
        if (elapsed >= stateRef.current.itemMs) submit(null);
      } else if (p === 'feedback' && elapsed >= FEEDBACK_MS) {
        if (isDone(stateRef.current)) return endGame();
        setLast(null);
        setTimeLeft(1);
        goTo('show');
        logBoard(stateRef.current);
      }
    };
    tick();
    const id = window.setInterval(tick, 50);
    return () => window.clearInterval(id);
  }, [status, now, submit, endGame, goTo, logBoard]);

  const onAnswer = useCallback(
    (c: Choice) => {
      if (statusRef.current !== 'running') return;
      submit(c);
    },
    [submit],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      const c = KEY_CHOICES[e.key];
      if (!c) return;
      e.preventDefault();
      onAnswer(c);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onAnswer]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'board', label: 'Board', value: `${Math.min(s.answered + 1, state.boards.length)}/${state.boards.length}` },
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'speedBonus', label: 'Speed bonus', value: s.speedBonus },
    ]);
  }, [state, setStats]);

  return (
    <Board
      state={state}
      phase={phase}
      started={status !== 'idle'}
      paused={status === 'paused'}
      won={status === 'finished'}
      timeLeft={timeLeft}
      last={last}
      onAnswer={onAnswer}
    />
  );
}
