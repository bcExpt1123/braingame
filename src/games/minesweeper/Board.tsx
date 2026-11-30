import type { CSSProperties } from 'react';
import { Cell } from './Cell';
import type { MinesweeperState } from './engine';

interface Props {
  state: MinesweeperState;
  onReveal: (index: number) => void;
  onFlag: (index: number) => void;
  /** Per-cell reveal delays for the latest move. */
  delays: Map<number, number>;
}

export function Board({ state, onReveal, onFlag, delays }: Props) {
  const lost = state.status === 'lost';
  return (
    <div className="ms-scroll">
      <div
        className={`ms-board${lost ? ' is-lost' : ''}${state.status === 'won' ? ' is-won' : ''}`}
        style={{ '--cols': state.cols } as CSSProperties}
        onContextMenu={(e) => e.preventDefault()}
      >
        {state.cells.map((cell, i) => (
          <Cell
            key={i}
            cell={cell}
            index={i}
            revealAll={lost}
            exploded={state.explodedIndex === i}
            delay={delays.get(i)}
            diag={Math.floor(i / state.cols) + (i % state.cols)}
            onReveal={onReveal}
            onFlag={onFlag}
          />
        ))}
      </div>
    </div>
  );
}
