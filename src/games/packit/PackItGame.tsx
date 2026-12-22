import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { answer, createGame, currentPuzzle, isDone, limitMs, summarize, type PackItState, type PuzzleRecord } from './engine';
import type { PackItSettings } from './settings';
import './packit.css';

const FEEDBACK_MS = 1000;
const FEEDBACK_MISS_MS = 1800;

export function PackItGame({ settings, status, log, setStats, finish }: GameProps<PackItSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('show');
  const [last, setLast] = useState<PuzzleRecord | null>(null);
  const [timeLeft, setTimeLeft] = useState(1);
  const stateRef = useRef<PackItState>(state);
  const phaseRef = useRef<Phase>('show');
  const lastRef = useRef<PuzzleRecord | null>(null);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const phaseAt = useRef<number | null>(null);

  const goTo = useCallback(
    (p: Phase) => {
      phaseRef.current = p;
      phaseAt.current = now();
      setPhase(p);
    },
    [now],
  );

  const logPuzzle = useCallback(
    (s: PackItState) => {
      const p = currentPuzzle(s);
      if (p) log('puzzle_shown', { n: s.records.length + 1, size: s.settings.size });
    },
    [log],
  );

  useEffect(() => {
    if (status === 'running' && phaseAt.current == null) {
      phaseAt.current = now();
      log('round_started', { size: settings.size, flips: settings.flips, rounds: settings.rounds, puzzleSec: settings.puzzleSec });
      logPuzzle(stateRef.current);
    }
  }, [status, now, log, logPuzzle, settings.size, settings.flips, settings.rounds, settings.puzzleSec]);

  const submit = useCallback(
    (given: number | null) => {
      if (phaseRef.current !== 'show' || phaseAt.current == null) return;
      const r = answer(stateRef.current, given, Math.min(limitMs(stateRef.current), now() - phaseAt.current));
      if (!r) return;
      stateRef.current = r.state;
      setState(r.state);
      setLast(r.record);
      lastRef.current = r.record;
      const rec = r.record;
      log('pick', { n: r.state.records.length, given: rec.given == null ? null : rec.given + 1, correct: rec.correct, rtMs: rec.rtMs, points: rec.points });
      goTo('feedback');
    },
    [goTo, log, now],
  );

  const endGame = useCallback(() => {
    goTo('done');
    const s = summarize(stateRef.current);
    log('finished', { correct: s.correct, wrong: s.wrong, timeouts: s.timeouts });
    finish({ result: 'won', stats: { correct: s.correct, wrong: s.wrong, timeouts: s.timeouts, accuracy: s.accuracy, speedBonus: s.speedBonus, medianRtMs: s.correct ? s.medianRtMs : '—' } });
  }, [finish, goTo, log]);

  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (phaseAt.current == null) return;
      const elapsed = now() - phaseAt.current;
      const p = phaseRef.current;
      const limit = limitMs(stateRef.current);
      if (p === 'show') {
        setTimeLeft(Math.max(0, 1 - elapsed / limit));
        if (elapsed >= limit) submit(null);
      } else if (p === 'feedback' && elapsed >= (lastRef.current?.correct ? FEEDBACK_MS : FEEDBACK_MISS_MS)) {
        if (isDone(stateRef.current)) return endGame();
        setLast(null);
        setTimeLeft(1);
        goTo('show');
        logPuzzle(stateRef.current);
      }
    };
    tick();
    const id = window.setInterval(tick, 50);
    return () => window.clearInterval(id);
  }, [status, now, submit, endGame, goTo, logPuzzle]);

  const onPick = useCallback(
    (i: number) => {
      if (statusRef.current !== 'running') return;
      submit(i);
    },
    [submit],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      const d = Number(e.key);
      if (!Number.isInteger(d) || d < 1 || d > 4) return;
      e.preventDefault();
      onPick(d - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onPick]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'puzzle', label: 'Puzzle', value: `${Math.min(s.answered + 1, state.puzzles.length)}/${state.puzzles.length}` },
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'speedBonus', label: 'Speed bonus', value: s.speedBonus },
    ]);
  }, [state, setStats]);

  return <Board state={state} phase={phase} started={status !== 'idle'} paused={status === 'paused'} won={status === 'finished'} timeLeft={timeLeft} last={last} onPick={onPick} />;
}
