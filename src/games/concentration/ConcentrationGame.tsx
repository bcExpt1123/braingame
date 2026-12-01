import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { Board } from './Board';
import { accuracy, createGame, flip, isComplete, resolveMismatch } from './engine';
import type { ConcentrationSettings } from './settings';
import './concentration.css';

export function ConcentrationGame({ settings, status, log, setStats, finish }: GameProps<ConcentrationSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const stateRef = useRef(state);
  const statusRef = useRef(status);
  statusRef.current = status;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const boardLogged = useRef(false);

  // Record the full layout once the session starts (this component is remounted for every new game).
  useEffect(() => {
    if (status === 'running' && !boardLogged.current) {
      boardLogged.current = true;
      log('board_created', {
        size: state.size,
        pairs: state.totalPairs,
        layout: state.cards.map((c) => c.value),
      });
    }
  }, [status, log, state]);

  useEffect(() => {
    const clicks = { key: 'clicks', label: 'Clicks', value: state.clicks };
    const rest = [
      { key: 'pairs', label: 'Pairs', value: `${state.matches}/${state.totalPairs}` },
      { key: 'moves', label: 'Moves', value: state.moves },
      { key: 'misses', label: 'Misses', value: state.misses },
      { key: 'accuracy', label: 'Accuracy', value: `${accuracy(state)}%` },
    ];
    // Count mode puts its measured value first.
    setStats(settings.mode === 'count' ? [clicks, ...rest] : [...rest.slice(0, 1), clicks, ...rest.slice(1)]);
  }, [state, setStats, settings.mode]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const apply = (next: typeof state) => {
    stateRef.current = next;
    setState(next);
  };

  const onFlip = useCallback(
    (index: number) => {
      if (statusRef.current !== 'running') return;
      const prev = stateRef.current;
      const { state: next, outcome } = flip(prev, index);
      if (outcome === 'ignored') return;
      apply(next);
      const n = prev.size;
      log('flip', { click: next.clicks, index, row: Math.floor(index / n) + 1, col: (index % n) + 1, value: next.cards[index].value });

      if (outcome === 'match') {
        log('match', { value: next.cards[index].value, indices: [prev.open[0], index], moves: next.moves });
        if (isComplete(next)) {
          finish({
            result: 'won',
            stats: {
              mode: settings.mode,
              clicks: next.clicks,
              moves: next.moves,
              matches: next.matches,
              misses: next.misses,
              accuracy: accuracy(next),
            },
          });
        }
      } else if (outcome === 'mismatch') {
        const [a, b] = next.open;
        log('mismatch', { values: [next.cards[a].value, next.cards[b].value], indices: [a, b], moves: next.moves });
        timer.current = setTimeout(() => apply(resolveMismatch(stateRef.current)), settings.mismatchDelayMs);
      }
    },
    [finish, log, settings.mismatchDelayMs, settings.mode],
  );

  return <Board state={state} onFlip={onFlip} />;
}
