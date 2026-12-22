import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { answer, createGame, currentRound, LIMIT_MS, OPTION_NAMES, summarize, isDone, type OddsOnState, type RoundRecord } from './engine';
import type { OddsOnSettings } from './settings';
import './oddson.css';

/** How long the odds stay up after a pick. */
const FEEDBACK_MS = 900;
const KEY_OPTION: Record<string, number> = { ArrowLeft: 0, '1': 0, ArrowRight: 1, '2': 1 };

export function OddsOnGame({ settings, status, log, setStats, finish }: GameProps<OddsOnSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('show');
  const [last, setLast] = useState<RoundRecord | null>(null);
  const [timeLeft, setTimeLeft] = useState(1);
  const stateRef = useRef<OddsOnState>(state);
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

  const logRound = useCallback(
    (s: OddsOnState) => {
      const r = currentRound(s);
      // The odds are left out: the log is on screen while you choose.
      if (r) log('round_shown', { n: s.records.length + 1, display: r.display, target: r.target });
    },
    [log],
  );

  useEffect(() => {
    if (status === 'running' && phaseAt.current == null) {
      phaseAt.current = now();
      log('round_started', { display: settings.display, closeness: settings.closeness, rounds: settings.rounds });
      logRound(stateRef.current);
    }
  }, [status, now, log, logRound, settings.display, settings.closeness, settings.rounds]);

  const submit = useCallback(
    (given: number | null) => {
      if (phaseRef.current !== 'show' || phaseAt.current == null) return;
      const r = answer(stateRef.current, given, now() - phaseAt.current);
      if (!r) return;
      stateRef.current = r.state;
      setState(r.state);
      setLast(r.record);
      const rec = r.record;
      log('answer', {
        n: r.state.records.length,
        target: rec.target,
        odds: rec.odds.join(' vs '),
        trap: rec.trap,
        expected: OPTION_NAMES[rec.answer],
        given: rec.given == null ? null : OPTION_NAMES[rec.given],
        correct: rec.correct,
        rtMs: rec.rtMs,
        speedBonus: rec.speedBonus,
      });
      goTo('feedback');
    },
    [goTo, log, now],
  );

  const endGame = useCallback(() => {
    goTo('done');
    const s = summarize(stateRef.current);
    log('finished', { correct: s.correct, wrong: s.wrong, timeouts: s.timeouts, trapRight: s.trapRight, trapTotal: s.trapTotal });
    finish({
      result: 'won',
      stats: {
        correct: s.correct,
        wrong: s.wrong,
        timeouts: s.timeouts,
        accuracy: s.accuracy,
        speedBonus: s.speedBonus,
        medianRtMs: s.correct ? s.medianRtMs : '—',
        traps: `${s.trapRight}/${s.trapTotal}`,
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
        setTimeLeft(Math.max(0, 1 - elapsed / LIMIT_MS));
        if (elapsed >= LIMIT_MS) submit(null);
      } else if (p === 'feedback' && elapsed >= FEEDBACK_MS) {
        if (isDone(stateRef.current)) return endGame();
        setLast(null);
        setTimeLeft(1);
        goTo('show');
        logRound(stateRef.current);
      }
    };
    tick();
    const id = window.setInterval(tick, 50);
    return () => window.clearInterval(id);
  }, [status, now, submit, endGame, goTo, logRound]);

  const onPick = useCallback(
    (g: number) => {
      if (statusRef.current !== 'running') return;
      submit(g);
    },
    [submit],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      const g = KEY_OPTION[e.key];
      if (g == null) return;
      e.preventDefault();
      onPick(g);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onPick]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'round', label: 'Round', value: `${Math.min(s.answered + 1, state.rounds.length)}/${state.rounds.length}` },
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
      onPick={onPick}
    />
  );
}
