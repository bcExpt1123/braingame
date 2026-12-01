import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { Board } from './Board';
import { chord, correctFlags, createBoard, mineIndices, reveal, toggleFlag, type MinesweeperState, type MoveResult } from './engine';
import { board3BV } from './score';
import type { MinesweeperSettings } from './settings';
import './minesweeper.css';

export function MinesweeperGame({ settings, status, log, setStats, finish }: GameProps<MinesweeperSettings>) {
  const [state, setState] = useState(() => createBoard(settings.rows, settings.cols, settings.mines));
  const stateRef = useRef(state);
  const statusRef = useRef(status);
  statusRef.current = status;
  const clicksRef = useRef(0);
  const [delays, setDelays] = useState<Map<number, number>>(() => new Map());
  const safeCells = settings.rows * settings.cols - settings.mines;

  useEffect(() => {
    setStats([
      { key: 'minesLeft', label: 'Mines left', value: state.mines - state.flags },
      { key: 'revealedSafe', label: 'Cleared', value: `${state.revealedCount}/${safeCells}` },
      { key: 'flags', label: 'Flags', value: state.flags },
    ]);
  }, [state, safeCells, setStats]);

  const apply = (next: MinesweeperState) => {
    stateRef.current = next;
    setState(next);
  };

  const pos = (i: number) => ({ row: Math.floor(i / settings.cols) + 1, col: (i % settings.cols) + 1 });

  const afterMove = (kind: 'reveal' | 'chord', index: number, r: MoveResult) => {
    if (r.opened.length === 0) return;
    clicksRef.current++;
    // Ripple outward from the click; on a loss, every mine pops in from the explosion.
    const origin = r.exploded ? r.state.explodedIndex! : index;
    const targets = r.exploded ? [...r.opened, ...mineIndices(r.state)] : r.opened;
    const or = Math.floor(origin / settings.cols);
    const oc = origin % settings.cols;
    const map = new Map<number, number>();
    for (const i of targets) {
      const d = Math.hypot(Math.floor(i / settings.cols) - or, (i % settings.cols) - oc);
      map.set(i, Math.min(700, Math.round(d * (r.exploded ? 45 : 28))));
    }
    setDelays(map);
    apply(r.state);
    if (r.placedNow) {
      log('mines_placed', {
        firstClick: pos(index),
        mines: mineIndices(r.state).map(pos),
        bv: board3BV(r.state),
      });
    }
    const cell = r.state.cells[index];
    log(kind, { ...pos(index), value: cell.mine ? 'mine' : cell.adj, opened: r.opened.length });
    const end = r.state.status;
    if (end === 'playing') return;
    if (r.exploded) log('explode', pos(r.state.explodedIndex!));
    finish({
      result: end === 'won' ? 'won' : 'lost',
      stats: {
        revealedSafe: r.state.cells.filter((c) => c.state === 'revealed' && !c.mine).length,
        bv: board3BV(r.state),
        clicks: clicksRef.current,
        flagsPlaced: r.state.flags,
        correctFlags: correctFlags(r.state),
      },
    });
  };

  const onReveal = useCallback((index: number) => {
    if (statusRef.current !== 'running') return;
    const s = stateRef.current;
    const cell = s.cells[index];
    if (cell.state === 'revealed') afterMove('chord', index, chord(s, index));
    else afterMove('reveal', index, reveal(s, index));
  }, [log, finish]);

  const onFlag = useCallback((index: number) => {
    if (statusRef.current !== 'running') return;
    const { state: next, flagged } = toggleFlag(stateRef.current, index);
    if (flagged == null) return;
    apply(next);
    log(flagged ? 'flag' : 'unflag', { ...pos(index), flags: next.flags });
  }, [log]);

  return <Board state={state} onReveal={onReveal} onFlag={onFlag} delays={delays} />;
}
