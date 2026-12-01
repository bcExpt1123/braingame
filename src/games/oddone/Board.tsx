import { memo, type CSSProperties } from 'react';
import { currentRound, isDone, tileLook, type Kind, type OddOneState, type Round } from './engine';

/** Feedback for the last tap, with a key so the same result can flash twice in a row. */
export interface Flash {
  kind: 'hit' | 'miss';
  index: number;
  key: number;
}

interface Props {
  state: OddOneState;
  grid: number;
  /** False before Start: the first grid stays hidden so it can't be searched early. */
  started: boolean;
  won: boolean;
  flash: Flash | null;
  onPick: (index: number) => void;
}

const KIND_HINT: Record<Kind, string> = { color: 'a different shade', angle: 'turned a little', size: 'a different size' };

/** An arrow with a notch, so any turn of it can be seen. */
const ARROW = '50,10 80,46 60,46 60,90 40,90 40,46 20,46';

function TileArt({ round, index }: { round: Round; index: number }) {
  const look = tileLook(round, index);
  const fill = `hsl(${round.hue} 62% ${look.light}%)`;
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="odd-art">
      {round.kind === 'color' && <rect x="12" y="12" width="76" height="76" rx="16" fill={fill} />}
      {round.kind === 'angle' && <polygon points={ARROW} fill={fill} transform={`rotate(${look.angle} 50 50)`} strokeLinejoin="round" />}
      {round.kind === 'size' && <circle cx="50" cy="50" r={34 * look.scale} fill={fill} />}
    </svg>
  );
}

const Tile = memo(function Tile({
  round, index, grid, flash, innerKey, disabled, onPick,
}: { round: Round; index: number; grid: number; flash?: 'hit' | 'miss'; innerKey: string; disabled: boolean; onPick: (i: number) => void }) {
  const r = Math.floor(index / grid);
  const c = index % grid;
  return (
    <button
      type="button"
      className={`odd-tile${flash ? ` is-${flash}` : ''}`}
      style={{ '--d': r + c } as CSSProperties}
      disabled={disabled}
      aria-label={`Row ${r + 1}, column ${c + 1}`}
      onPointerDown={(e) => {
        e.preventDefault();
        onPick(index);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPick(index);
        }
      }}
    >
      {/* Only this layer is re-keyed (new round, new flash), so the button keeps keyboard focus. */}
      <span className={`odd-inner${flash ? ` flash-${flash}` : ''}`} key={innerKey}>
        <TileArt round={round} index={index} />
      </span>
    </button>
  );
});

export function Board({ state, grid, started, won, flash, onPick }: Props) {
  const done = isDone(state);
  // After the last round, keep showing it (with the odd tile marked) under the win animation.
  const round = currentRound(state) ?? state.rounds.at(-1)!;
  const shown = state.results.length;
  const playing = started && !done;
  return (
    <div className={`odd-board${won ? ' is-won' : ''}`} style={{ '--g': grid } as CSSProperties}>
      <div className="odd-top">
        <span className="qm-chip">
          Round {Math.min(shown + 1, state.rounds.length)}/{state.rounds.length}
        </span>
        <div className="odd-progress" aria-hidden>
          <span style={{ '--p': shown / state.rounds.length } as CSSProperties} />
        </div>
      </div>
      <p className="odd-hint muted small" aria-live="polite">
        {won ? 'All found!' : started ? <>Find the tile that is <strong>{KIND_HINT[round.kind]}</strong>.</> : 'Find the one tile that is different.'}
      </p>
      <div className="odd-grid" role="group" aria-label="Tiles">
        {Array.from({ length: round.cells }, (_, i) =>
          started ? (
            <Tile
              key={i}
              innerKey={`${shown}-${flash?.index === i ? flash.key : 0}`}
              round={round}
              index={i}
              grid={grid}
              flash={won && i === round.oddIndex ? 'hit' : flash?.index === i && flash.kind === 'miss' ? 'miss' : undefined}
              disabled={!playing}
              onPick={onPick}
            />
          ) : (
            <span key={i} className="odd-tile odd-blank" style={{ '--d': Math.floor(i / grid) + (i % grid) } as CSSProperties} />
          ),
        )}
      </div>
    </div>
  );
}
