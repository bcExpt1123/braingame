import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Flash } from './Board';
import { answer, createGame, summarize, type ColorId } from './engine';
import type { StroopSettings } from './settings';
import './stroop.css';

export function StroopGame({ settings, status, log, setStats, finish }: GameProps<StroopSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [flash, setFlash] = useState<Flash | null>(null);
  const stateRef = useRef(state);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  /** When the current word appeared (pausable clock). */
  const shownAt = useRef<number | null>(null);
  const logged = useRef(false);

  useEffect(() => {
    if (status === 'running' && !logged.current) {
      logged.current = true;
      shownAt.current = now();
      log('trials_created', { colors: state.palette, trials: state.trials.map((t) => `${t.word}/${t.ink}`) });
    }
  }, [status, log, now, state]);

  useEffect(() => {
    const s = summarize(state.answers);
    setStats([
      { key: 'trial', label: 'Trial', value: `${Math.min(s.answered + 1, state.trials.length)}/${state.trials.length}` },
      { key: 'correct', label: 'Correct', value: s.correct },
      { key: 'errors', label: 'Errors', value: s.errors },
      { key: 'meanRtMs', label: 'Avg', value: s.correct ? `${s.meanRtMs} ms` : '—' },
    ]);
  }, [state, setStats]);

  const onPick = useCallback(
    (picked: ColorId) => {
      if (statusRef.current !== 'running') return;
      const t = now();
      const r = answer(stateRef.current, picked, t - (shownAt.current ?? t));
      if (r.outcome === 'ignored' || !r.trial || !r.answer) return;
      shownAt.current = t;
      stateRef.current = r.state;
      setState(r.state);
      setFlash({ picked, kind: r.answer.correct ? 'hit' : 'miss', key: performance.now() });
      log('answer', {
        trial: r.state.answers.length,
        word: r.trial.word,
        ink: r.trial.ink,
        picked,
        correct: r.answer.correct,
        congruent: r.answer.congruent,
        rtMs: r.answer.rtMs,
      });

      if (r.outcome === 'done') {
        const s = summarize(r.state.answers);
        finish({
          result: 'won',
          stats: {
            correct: s.correct,
            errors: s.errors,
            accuracy: s.accuracy,
            meanRtMs: s.meanRtMs,
            congruentRtMs: s.congruentRtMs ?? '—',
            incongruentRtMs: s.incongruentRtMs ?? '—',
            interferenceMs: s.interferenceMs ?? '—',
          },
        });
      }
    },
    [finish, log, now],
  );

  // Number keys 1…n pick the answer buttons from left to right.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea')) return;
      const n = Number(e.key);
      if (!Number.isInteger(n) || n < 1 || n > stateRef.current.palette.length) return;
      e.preventDefault();
      onPick(stateRef.current.palette[n - 1]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onPick]);

  return <Board state={state} started={status !== 'idle'} flash={flash} onPick={onPick} />;
}
