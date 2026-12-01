import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { Board, type FlipCounts } from './Board';
import { createGame, hint, litCount, reset, tap, type FlipGridState } from './engine';
import type { FlipGridSettings } from './settings';
import './flipgrid.css';

/** The board as rows of # (lit) and . (dark), for the log. */
function boardText(s: FlipGridState): string {
  const rows: string[] = [];
  for (let r = 0; r < s.size; r++) rows.push(s.lights.slice(r * s.size, (r + 1) * s.size).map((on) => (on ? '#' : '.')).join(''));
  return rows.join('/');
}

export function FlipGridGame({ settings, status, log, setStats, finish }: GameProps<FlipGridSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [flipCounts, setFlipCounts] = useState<FlipCounts>(() => Array(settings.size * settings.size).fill(0));
  const [hintIndex, setHintIndex] = useState<number | null>(null);
  const stateRef = useRef(state);
  const statusRef = useRef(status);
  statusRef.current = status;
  const resets = useRef(0);
  const logged = useRef(false);

  const commit = (next: FlipGridState) => {
    stateRef.current = next;
    setState(next);
  };

  const bumpFlips = (cells: number[]) =>
    setFlipCounts((prev) => {
      const next = prev.slice();
      for (const i of cells) next[i] = (next[i] ?? 0) + 1;
      return next;
    });

  useEffect(() => {
    if (status === 'running' && !logged.current) {
      logged.current = true;
      const s = stateRef.current;
      log('puzzle_created', { size: s.size, pattern: s.pattern, lit: litCount(s.lights), par: s.par, board: boardText(s) });
    }
  }, [status, log]);

  useEffect(() => {
    setStats([
      { key: 'moves', label: 'Moves', value: state.moves },
      { key: 'par', label: 'Fewest', value: state.par },
      { key: 'lit', label: 'Lit', value: litCount(state.lights) },
      { key: 'hints', label: 'Hints', value: state.hints },
    ]);
  }, [state, setStats]);

  const onTap = useCallback(
    (index: number) => {
      if (statusRef.current !== 'running') return;
      const prev = stateRef.current;
      const r = tap(prev, index);
      if (r.flipped.length === 0) return;
      commit(r.state);
      bumpFlips(r.flipped);
      setHintIndex(null);
      log('press', { move: r.state.moves, row: Math.floor(index / prev.size) + 1, col: (index % prev.size) + 1, lit: litCount(r.state.lights) });
      if (r.state.solved) {
        log('solved', { moves: r.state.moves, par: r.state.par, hints: r.state.hints });
        finish({
          result: 'won',
          stats: { moves: r.state.moves, par: r.state.par, lit: 0, extraMoves: r.state.moves - r.state.par, hints: r.state.hints, resets: resets.current },
        });
      }
    },
    [finish, log],
  );

  const onHint = useCallback(() => {
    if (statusRef.current !== 'running') return;
    const r = hint(stateRef.current);
    if (r.index == null) return;
    commit(r.state);
    setHintIndex(r.index);
    log('hint', { row: Math.floor(r.index / r.state.size) + 1, col: (r.index % r.state.size) + 1, remaining: r.remaining });
  }, [log]);

  const onReset = useCallback(() => {
    if (statusRef.current !== 'running') return;
    const prev = stateRef.current;
    const next = reset(prev);
    if (next === prev) return;
    resets.current++;
    commit(next);
    bumpFlips(next.lights.flatMap((on, i) => (on !== prev.lights[i] ? [i] : [])));
    setHintIndex(null);
    log('reset', { lit: litCount(next.lights) });
  }, [log]);

  return (
    <Board
      state={state}
      started={status !== 'idle'}
      won={status === 'finished'}
      flipCounts={flipCounts}
      hintIndex={hintIndex}
      onTap={onTap}
      onHint={onHint}
      onReset={onReset}
    />
  );
}
