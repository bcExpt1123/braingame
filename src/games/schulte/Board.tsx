import { memo, type CSSProperties } from 'react';
import { isFound, moveCursor, type SchulteState } from './engine';

interface Props {
  state: SchulteState;
  markFound: boolean;
  /** Cell to flash, with a key so repeated flashes on the same cell replay. */
  flash: { index: number; kind: 'hit' | 'miss'; key: number } | null;
  onTap: (index: number) => void;
  /** Cell under the keyboard cursor: the board's one Tab stop. */
  cursor: number;
  /** Arrow keys move the cursor while the board has focus. Leave out when keys are handled elsewhere (local versus). */
  onCursor?: (index: number) => void;
  /** Always show the cursor, not only on keyboard focus (local versus, where the board never has focus). */
  showCursor?: boolean;
}

const Cell = memo(function Cell({
  value, index, diag, found, flash, flashKey, cursor, showCursor, onTap,
}: { value: string; index: number; diag: number; found: boolean; flash?: 'hit' | 'miss'; flashKey?: number; cursor: boolean; showCursor?: boolean; onTap: (i: number) => void }) {
  return (
    // The button carries only the entry animation (deal / reshuffle); the face carries the
    // look (found, flash, win), so the two never fight over opacity/transform. Only the face
    // is re-keyed to replay a flash, so the button's entry animation doesn't restart.
    <button
      type="button"
      className={`sch-cell${showCursor && cursor ? ' cursor' : ''}`}
      style={{ '--i': index, '--d': diag } as CSSProperties}
      data-index={index}
      // Roving tabindex: Tab reaches the board once, the arrows move within it.
      tabIndex={cursor ? 0 : -1}
      aria-label={found ? `${value}, found` : value}
      onPointerDown={(e) => {
        // Pointer-down feels faster than click for a speed game.
        e.preventDefault();
        onTap(index);
      }}
    >
      <span key={flashKey ?? 0} className={`sch-face${found ? ' found' : ''}${flash ? ` flash-${flash}` : ''}`}>
        {value}
      </span>
    </button>
  );
});

export function Board({ state, markFound, flash, onTap, cursor, onCursor, showCursor }: Props) {
  const longest = Math.max(...state.sequence.map((v) => v.length));
  const won = state.next >= state.sequence.length;
  return (
    <div
      key={state.shuffleOnHit ? state.next : 0}
      className={`sch-board${state.shuffleOnHit && state.next > 0 ? ' reshuffled' : ''}${won ? ' is-won' : ''}`}
      style={{ '--n': state.size, '--font-scale': longest <= 1 ? 0.5 : longest === 2 ? 0.42 : 0.34 } as CSSProperties}
      role="group"
      aria-label="Schulte table: arrow keys move, Enter or Space picks"
      onKeyDown={onCursor && ((e) => {
        const cell = (e.target as HTMLElement).closest<HTMLElement>('.sch-cell');
        if (!cell || e.ctrlKey || e.metaKey || e.altKey) return;
        const index = Number(cell.dataset.index);
        if (e.key === 'Enter' || e.key === ' ') {
          // preventDefault also stops the button's own click / page scroll.
          e.preventDefault();
          if (!e.repeat) onTap(index);
          return;
        }
        const next = moveCursor(index, state.size, e.key);
        if (next == null) return;
        e.preventDefault();
        onCursor(next);
        e.currentTarget.querySelector<HTMLElement>(`[data-index="${next}"]`)?.focus();
      })}
    >
      {state.cells.map((value, i) => (
        <Cell
          key={i}
          value={value}
          index={i}
          // Diagonal position, so the win light sweeps from the top-left corner.
          diag={Math.floor(i / state.size) + (i % state.size)}
          found={markFound && isFound(state, value)}
          flash={flash?.index === i ? flash.kind : undefined}
          flashKey={flash?.index === i ? flash.key : undefined}
          cursor={cursor === i}
          showCursor={showCursor}
          onTap={onTap}
        />
      ))}
    </div>
  );
}
