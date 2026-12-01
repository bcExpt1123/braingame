import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type KeyId, type LastResult } from './Board';
import { createGame, currentPuzzle, isSolved, submit, summarize, type NumSeqState } from './engine';
import type { NumSeqSettings } from './settings';
import './numseq.css';

/** Longest answer that can be typed (answers stay under 10 000). */
const MAX_DIGITS = 5;

export function NumSeqGame({ settings, status, log, setStats, finish }: GameProps<NumSeqSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [entry, setEntry] = useState('');
  const [last, setLast] = useState<LastResult | null>(null);
  const stateRef = useRef<NumSeqState>(state);
  const entryRef = useRef('');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  /** When the current puzzle appeared (pausable clock). */
  const shownAt = useRef<number | null>(null);

  const logShown = useCallback(
    (s: NumSeqState) => {
      const p = currentPuzzle(s);
      // Terms only: the answer and the rule would give it away in the on-screen log.
      if (p) log('puzzle_shown', { n: s.answers.length + 1, level: p.level, terms: p.terms.join(', ') });
    },
    [log],
  );

  useEffect(() => {
    if (status === 'running' && shownAt.current == null) {
      shownAt.current = now();
      logShown(stateRef.current);
    }
  }, [status, now, logShown]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'puzzle', label: 'Puzzle', value: `${Math.min(s.answered + 1, state.puzzles.length)}/${state.puzzles.length}` },
      { key: 'correct', label: 'Correct', value: s.correct },
      { key: 'errors', label: 'Errors', value: s.errors },
      { key: 'medianRtMs', label: 'Median', value: s.correct ? `${(s.medianRtMs / 1000).toFixed(1)} s` : '—' },
    ]);
  }, [state, setStats]);

  const setTyped = (v: string) => {
    entryRef.current = v;
    setEntry(v);
  };

  const commit = useCallback(
    (value: string) => {
      const t = now();
      const r = submit(stateRef.current, Number(value), t - (shownAt.current ?? t));
      if (r.outcome === 'ignored' || !r.puzzle || !r.answer) return;
      shownAt.current = t;
      stateRef.current = r.state;
      setState(r.state);
      setTyped('');
      setLast({ puzzle: r.puzzle, given: r.answer.given, correct: r.answer.correct, key: performance.now() });
      log('answer', {
        n: r.state.answers.length,
        kind: r.puzzle.kind,
        level: r.puzzle.level,
        terms: r.puzzle.terms.join(', '),
        expected: r.puzzle.answer,
        given: r.answer.given,
        correct: r.answer.correct,
        rtMs: r.answer.rtMs,
        rule: r.puzzle.rule,
      });
      if (r.outcome === 'done') {
        const s = summarize(r.state);
        const kinds = Object.entries(s.byKind).map(([k, v]) => `${k} ${v!.correct}/${v!.total}`).join(', ');
        finish({
          result: 'won',
          stats: { correct: s.correct, errors: s.errors, accuracy: s.accuracy, medianRtMs: s.correct ? s.medianRtMs : '—', levelSum: s.levelSum, byPattern: kinds },
        });
        return;
      }
      logShown(r.state);
    },
    [finish, log, logShown, now],
  );

  const onKey = useCallback(
    (key: KeyId) => {
      if (statusRef.current !== 'running') return;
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
      // Also keeps Enter from clicking a focused control button (e.g. Pause).
      e.preventDefault();
      onKey(key);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status, onKey]);

  return <Board state={state} entry={entry} started={status !== 'idle'} won={status === 'finished'} last={last} onKey={onKey} />;
}
