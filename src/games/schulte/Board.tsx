import { memo, type CSSProperties } from 'react';
import { isFound, type SchulteState } from './engine';

interface Props {
  state: SchulteState;
  markFound: boolean;
  /** Cell to flash, with a key so repeated flashes on the same cell replay. */
  flash: { index: number; kind: 'hit' | 'miss'; key: number } | null;
  onTap: (index: number) => void;
}

const Cell = memo(function Cell({
  value, index, diag, found, flash, flashKey, onTap,
}: { value: string; index: number; diag: number; found: boolean; flash?: 'hit' | 'miss'; flashKey?: number; onTap: (i: number) => void }) {
  return (
    <button
      type="button"
      data-flash={flashKey}
      className={`sch-cell${found ? ' found' : ''}${flash ? ` flash-${flash}` : ''}`}
      style={{ '--i': index, '--d': diag } as CSSProperties}
      onPointerDown={(e) => {
        // Pointer-down feels faster than click for a speed game.
        e.preventDefault();
        onTap(index);
      }}
    >
      {value}
    </button>
  );
});

export function Board({ state, markFound, flash, onTap }: Props) {
  const longest = Math.max(...state.sequence.map((v) => v.length));
  const won = state.next >= state.sequence.length;
  return (
    <div
      key={state.shuffleOnHit ? state.next : 0}
      className={`sch-board${state.shuffleOnHit && state.next > 0 ? ' reshuffled' : ''}${won ? ' is-won' : ''}`}
      style={{ '--n': state.size, '--font-scale': longest <= 1 ? 0.5 : longest === 2 ? 0.42 : 0.34 } as CSSProperties}
    >
      {state.cells.map((value, i) => (
        <Cell
          // A new key replays the flash animation even on the same cell.
          key={`${i}-${flash?.index === i ? flash.key : 0}`}
          value={value}
          index={i}
          // Diagonal position, so the win light sweeps from the top-left corner.
          diag={Math.floor(i / state.size) + (i % state.size)}
          found={markFound && isFound(state, value)}
          flash={flash?.index === i ? flash.kind : undefined}
          flashKey={flash?.index === i ? flash.key : undefined}
          onTap={onTap}
        />
      ))}
    </div>
  );
}
