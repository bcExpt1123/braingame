import { memo, useRef, type CSSProperties, type KeyboardEvent } from 'react';
import { litCount, type FlipGridState } from './engine';

/** How many times each tile has flipped; the parity picks one of two identical animations, so each flip replays it without remounting the tile (which would drop keyboard focus). */
export type FlipCounts = readonly number[];

interface Props {
  state: FlipGridState;
  /** False before Start: tiles stay dark so the board can't be planned ahead. */
  started: boolean;
  won: boolean;
  flipCounts: FlipCounts;
  hintIndex: number | null;
  onTap: (index: number) => void;
  onHint: () => void;
  onReset: () => void;
}

const ARROWS: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

const Tile = memo(function Tile({
  index, size, lit, flips, hinted, disabled, onTap, onArrow,
}: {
  index: number; size: number; lit: boolean; flips: number; hinted: boolean; disabled: boolean;
  onTap: (i: number) => void; onArrow: (i: number, e: KeyboardEvent) => void;
}) {
  const r = Math.floor(index / size);
  const c = index % size;
  return (
    <button
      type="button"
      className={`fg-tile${lit ? ' is-lit' : ''}${flips ? ` flip-${flips % 2}` : ''}${hinted ? ' is-hint' : ''}`}
      style={{ '--d': r + c } as CSSProperties}
      data-index={index}
      disabled={disabled}
      aria-label={`Row ${r + 1}, column ${c + 1}, ${lit ? 'lit' : 'dark'}`}
      aria-pressed={lit}
      onPointerDown={(e) => {
        e.preventDefault();
        onTap(index);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onTap(index);
        } else onArrow(index, e);
      }}
    />
  );
});

export function Board({ state, started, won, flipCounts, hintIndex, onTap, onHint, onReset }: Props) {
  const gridRef = useRef<HTMLDivElement>(null);
  const lit = litCount(state.lights);
  const playing = started && !won;

  // Arrow keys move focus between tiles.
  const onArrow = (index: number, e: KeyboardEvent) => {
    const step = ARROWS[e.key];
    if (!step) return;
    e.preventDefault();
    const r = Math.min(state.size - 1, Math.max(0, Math.floor(index / state.size) + step[0]));
    const c = Math.min(state.size - 1, Math.max(0, (index % state.size) + step[1]));
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-index="${r * state.size + c}"]`)?.focus();
  };

  return (
    <div className={`fg-board${won ? ' is-won' : ''}`} style={{ '--n': state.size } as CSSProperties}>
      <p className="fg-status" aria-live="polite">
        {won ? (
          <strong>All dark in {state.moves} moves</strong>
        ) : started ? (
          <>
            <strong>{lit}</strong> lit · fewest moves <strong>{state.par}</strong>
          </>
        ) : (
          'Turn every tile dark'
        )}
      </p>
      <div className="fg-grid" ref={gridRef} role="group" aria-label="Tiles">
        {state.lights.map((on, i) => (
          <Tile
            key={i}
            index={i}
            size={state.size}
            lit={started && on}
            flips={flipCounts[i] ?? 0}
            hinted={playing && hintIndex === i}
            disabled={!playing}
            onTap={onTap}
            onArrow={onArrow}
          />
        ))}
      </div>
      <div className="fg-actions">
        <button type="button" className="fg-action" disabled={!playing} onClick={onHint}>
          💡 Hint
        </button>
        <button type="button" className="fg-action" disabled={!playing || state.lights.every((v, i) => v === state.initial[i])} onClick={onReset}>
          ↺ Reset board
        </button>
      </div>
    </div>
  );
}
