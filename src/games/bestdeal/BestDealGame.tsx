import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { answer, createGame, currentRound, GROUP_NAMES, isDone, summarize, valueText, type BestDealState, type RoundRecord } from './engine';
import type { BestDealSettings } from './settings';
import './bestdeal.css';

/** How long the totals stay up after a pick. */
const FEEDBACK_MS = 900;
/** Group picked by a key: 1–3, or arrows by position. */
function keyGroup(key: string, groups: number): number | null {
  if (key >= '1' && key <= String(groups)) return Number(key) - 1;
  if (key === 'ArrowLeft') return 0;
  if (key === 'ArrowRight') return groups - 1;
  if (key === 'ArrowDown' && groups === 3) return 1;
  return null;
}

export function BestDealGame({ settings, status, log, setStats, finish }: GameProps<BestDealSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('show');
  const [last, setLast] = useState<RoundRecord | null>(null);
  const [timeLeft, setTimeLeft] = useState(1);
  const stateRef = useRef<BestDealState>(state);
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
    (s: BestDealState) => {
      const r = currentRound(s);
      if (r) log('round_shown', { n: s.records.length + 1, kind: r.kind, groups: r.groups.map((g) => g.map((v) => valueText(r.kind, v)).join(' ')).join(' | ') });
    },
    [log],
  );

  useEffect(() => {
    if (status === 'running' && phaseAt.current == null) {
      phaseAt.current = now();
      log('round_started', { kind: settings.kind, groups: settings.groups, items: settings.items, closeness: settings.closeness, rounds: settings.rounds });
      logRound(stateRef.current);
    }
  }, [status, now, log, logRound, settings.kind, settings.groups, settings.items, settings.closeness, settings.rounds]);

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
        totals: rec.totals.map((v) => valueText(rec.kind, v)).join(' | '),
        expected: GROUP_NAMES[rec.answer],
        given: rec.given == null ? null : GROUP_NAMES[rec.given],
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
    log('finished', { correct: s.correct, wrong: s.wrong, timeouts: s.timeouts });
    finish({
      result: 'won',
      stats: {
        correct: s.correct,
        wrong: s.wrong,
        timeouts: s.timeouts,
        accuracy: s.accuracy,
        speedBonus: s.speedBonus,
        medianRtMs: s.correct ? s.medianRtMs : '—',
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
        setTimeLeft(Math.max(0, 1 - elapsed / stateRef.current.limitMs));
        if (elapsed >= stateRef.current.limitMs) submit(null);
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
      const g = keyGroup(e.key, settings.groups);
      if (g == null) return;
      e.preventDefault();
      onPick(g);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onPick, settings.groups]);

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
