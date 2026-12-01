import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Flash } from './Board';
import { answer, createGame, summarize, type Choice } from './engine';
import type { RotationSettings } from './settings';
import './rotation.css';

const KEY_CHOICE: Record<string, Choice> = { ArrowLeft: 'same', '1': 'same', ArrowRight: 'mirror', '2': 'mirror' };

export function RotationGame({ settings, status, log, setStats, finish }: GameProps<RotationSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [flash, setFlash] = useState<Flash | null>(null);
  const stateRef = useRef(state);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  /** When the current pair appeared (pausable clock). */
  const shownAt = useRef<number | null>(null);
  const logged = useRef(false);

  useEffect(() => {
    if (status === 'running' && !logged.current) {
      logged.current = true;
      shownAt.current = now();
      log('trials_created', {
        trials: state.trials.length,
        cells: settings.cells,
        angles: settings.angles,
        mirrored: state.trials.filter((t) => t.mirrored).length,
      });
    }
  }, [status, log, now, state, settings]);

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
    (choice: Choice) => {
      if (statusRef.current !== 'running') return;
      const t = now();
      const r = answer(stateRef.current, choice, t - (shownAt.current ?? t));
      if (r.outcome === 'ignored' || !r.trial || !r.answer) return;
      shownAt.current = t;
      stateRef.current = r.state;
      setState(r.state);
      setFlash({ picked: choice, kind: r.answer.correct ? 'hit' : 'miss', key: performance.now() });
      log('answer', {
        trial: r.state.answers.length,
        choice,
        mirrored: r.answer.mirrored,
        angle: r.answer.angle,
        correct: r.answer.correct,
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
            msPer90: s.msPer90 ?? '—',
          },
        });
      }
    },
    [finish, log, now],
  );

  // ← / 1 = same, → / 2 = mirror.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea')) return;
      const choice = KEY_CHOICE[e.key];
      if (!choice) return;
      e.preventDefault();
      onPick(choice);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onPick]);

  return <Board state={state} started={status !== 'idle'} flash={flash} onPick={onPick} />;
}
