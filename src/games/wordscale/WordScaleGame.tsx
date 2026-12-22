import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { accuracy, check, createGame, currentPuzzle, isDone, place, summarize, unplace, type PuzzleRecord, type WordScaleState } from './engine';
import type { WordScaleSettings } from './settings';
import './wordscale.css';

/** How long the checked order stays up (longer when it was wrong, to read the right one). */
const FEEDBACK_MS = 1200;
const FEEDBACK_MISS_MS = 2600;

export function WordScaleGame({ settings, status, log, setStats, finish }: GameProps<WordScaleSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('show');
  const [last, setLast] = useState<PuzzleRecord | null>(null);
  const [timeLeft, setTimeLeft] = useState(1);
  const stateRef = useRef<WordScaleState>(state);
  const phaseRef = useRef<Phase>('show');
  const lastRef = useRef<PuzzleRecord | null>(null);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const phaseAt = useRef<number | null>(null);

  const commit = (next: WordScaleState) => {
    stateRef.current = next;
    setState(next);
  };

  const goTo = useCallback(
    (p: Phase) => {
      phaseRef.current = p;
      phaseAt.current = now();
      setPhase(p);
    },
    [now],
  );

  const logPuzzle = useCallback(
    (s: WordScaleState) => {
      const p = currentPuzzle(s);
      if (p) log('puzzle_shown', { n: s.records.length + 1, topic: p.scale.topic, pool: p.pool.join(', ') });
    },
    [log],
  );

  useEffect(() => {
    if (status === 'running' && phaseAt.current == null) {
      phaseAt.current = now();
      log('round_started', { words: settings.words, puzzles: settings.puzzles, limitSec: settings.limitSec });
      logPuzzle(stateRef.current);
    }
  }, [status, now, log, logPuzzle, settings.words, settings.puzzles, settings.limitSec]);

  const afterCheck = useCallback(
    (r: { state: WordScaleState; record: PuzzleRecord }) => {
      commit(r.state);
      lastRef.current = r.record;
      setLast(r.record);
      const rec = r.record;
      log('checked', { n: r.state.records.length, topic: rec.topic, order: rec.order.join(' → '), given: rec.given.map((w) => w ?? '—').join(' → '), rightPlaces: rec.rightPlaces, perfect: rec.perfect, timedOut: rec.timedOut, points: rec.points, rtMs: rec.rtMs });
      goTo('feedback');
    },
    [goTo, log],
  );

  const endGame = useCallback(() => {
    goTo('done');
    const s = summarize(stateRef.current);
    log('finished', { perfect: s.perfect, puzzles: s.puzzles, rightPlaces: s.rightPlaces, totalPlaces: s.totalPlaces });
    finish({
      result: 'won',
      stats: {
        perfect: s.perfect,
        rightPlaces: s.rightPlaces,
        totalPlaces: s.totalPlaces,
        accuracy: accuracy(s),
        timeouts: s.timeouts,
        medianRtMs: s.puzzles > s.timeouts ? s.medianRtMs : '—',
      },
    });
  }, [finish, goTo, log]);

  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (phaseAt.current == null) return;
      const elapsed = now() - phaseAt.current;
      const p = phaseRef.current;
      const limit = stateRef.current.limitMs;
      if (p === 'show' && limit > 0) {
        setTimeLeft(Math.max(0, 1 - elapsed / limit));
        if (elapsed >= limit) afterCheck(check(stateRef.current, elapsed, true)!);
      } else if (p === 'feedback' && elapsed >= (lastRef.current?.perfect ? FEEDBACK_MS : FEEDBACK_MISS_MS)) {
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
  }, [status, now, afterCheck, endGame, goTo, logPuzzle]);

  const onPlace = useCallback(
    (i: number) => {
      if (statusRef.current !== 'running' || phaseRef.current !== 'show' || phaseAt.current == null) return;
      const r = place(stateRef.current, i, now() - phaseAt.current);
      if (r.state === stateRef.current) return;
      if (r.record) afterCheck({ state: r.state, record: r.record });
      else commit(r.state);
    },
    [afterCheck, now],
  );

  const onUnplace = useCallback((slot: number) => {
    if (statusRef.current !== 'running' || phaseRef.current !== 'show') return;
    commit(unplace(stateRef.current, slot));
  }, []);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        onUnplace(stateRef.current.placed.length - 1);
        return;
      }
      if (e.key.length !== 1 || e.key < '1' || e.key > String(settings.words)) return;
      e.preventDefault();
      onPlace(Number(e.key) - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onPlace, onUnplace, settings.words]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'puzzle', label: 'Puzzle', value: `${Math.min(s.puzzles + 1, state.puzzles.length)}/${state.puzzles.length}` },
      { key: 'perfect', label: 'Perfect', value: s.perfect },
      { key: 'points', label: 'Points', value: s.points },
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
      onPlace={onPlace}
      onUnplace={onUnplace}
    />
  );
}
