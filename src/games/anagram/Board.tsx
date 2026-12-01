import { memo, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';

/** Feedback for the last word, with a key so the same result can flash twice in a row. */
export interface Flash {
  kind: 'hit' | 'miss' | 'skip';
  key: number;
}

export type Action = 'hint' | 'shuffle' | 'skip' | 'back';

interface Props {
  tiles: string[];
  /** Tile indices placed so far, in order. */
  entry: number[];
  hints: number;
  canHint: boolean;
  /** Share of the round still left, 0–1. */
  timeLeft: number;
  secondsLeft: number;
  length: number;
  solved: number;
  /** False before Start: the letters stay hidden. */
  started: boolean;
  won: boolean;
  flash: Flash | null;
  /** Short line under the word, e.g. the answer to a skipped word. */
  note: string | null;
  /** Changes when a new word is shown, so the tiles deal in again. */
  puzzleKey: number;
  onTile: (index: number) => void;
  onAction: (action: Action) => void;
}

/** Pointer-down feels faster than click and keeps focus (and the phone keyboard) away. */
function press(fn: () => void) {
  return {
    onPointerDown: (e: PointerEvent) => {
      e.preventDefault();
      fn();
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        fn();
      }
    },
  };
}

const Tile = memo(function Tile({ letter, index, used, onTile }: { letter: string; index: number; used: boolean; onTile: (i: number) => void }) {
  return (
    <button
      type="button"
      className={`ana-tile${used ? ' is-used' : ''}`}
      style={{ '--i': index } as CSSProperties}
      aria-label={`Letter ${letter.toUpperCase()}`}
      disabled={used}
      {...press(() => onTile(index))}
    >
      {letter}
    </button>
  );
});

const ACTIONS: { id: Action; label: string; key: string; name: string }[] = [
  { id: 'hint', label: '💡 Hint', key: '1', name: 'Hint: reveal the next letter' },
  { id: 'shuffle', label: '🔀 Shuffle', key: 'Space', name: 'Shuffle the tiles' },
  { id: 'skip', label: '↷ Skip', key: '2', name: 'Skip this word' },
  { id: 'back', label: '⌫', key: 'Bksp', name: 'Delete the last letter' },
];

export function Board(p: Props) {
  const { tiles, entry, hints, won, started } = p;
  return (
    <div className={`ana-board${won ? ' is-won' : ''}${!won && started && p.secondsLeft <= 10 ? ' is-low' : ''}`}>
      <div className="qm-top">
        <span className="qm-chip" key={p.length}>
          {p.length} letters
        </span>
        <span className="qm-chip">Solved {p.solved}</span>
        <span className="qm-chip qm-clock" aria-label={`${p.secondsLeft} seconds left`}>
          {p.secondsLeft}s
        </span>
      </div>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': p.timeLeft } as CSSProperties} />
      </div>
      <div className={`ana-stage${p.flash && !won ? ` flash-${p.flash.kind}` : ''}`} key={p.flash?.key ?? 0} aria-live="polite">
        {won ? (
          <span className="qm-done">
            Time! <small>{p.solved} solved</small>
          </span>
        ) : started ? (
          <div className="ana-slots" aria-label={`Your word: ${entry.map((i) => tiles[i]).join('') || 'empty'}`}>
            {tiles.map((_, i) => {
              const placed = entry[i];
              return (
                <span key={i} className={`ana-slot${placed != null ? ' is-filled' : ''}${i < hints ? ' is-hint' : ''}`}>
                  {placed != null ? tiles[placed] : ''}
                </span>
              );
            })}
          </div>
        ) : (
          <span className="qm-problem qm-ready">READY</span>
        )}
        {p.note && !won && <span className="ana-note">{p.note}</span>}
      </div>
      <div className="ana-tiles" role="group" aria-label="Letter tiles" key={started ? p.puzzleKey : -1}>
        {started
          ? tiles.map((t, i) => <Tile key={i} letter={t} index={i} used={entry.includes(i)} onTile={p.onTile} />)
          : tiles.map((_, i) => (
              <span key={i} className="ana-tile is-blank" style={{ '--i': i } as CSSProperties} aria-hidden>
                ?
              </span>
            ))}
      </div>
      <div className="ana-actions" role="group" aria-label="Actions">
        {ACTIONS.map((a, i) => (
          <button
            key={a.id}
            type="button"
            className={`ana-action ana-action-${a.id}`}
            style={{ '--i': i } as CSSProperties}
            aria-label={a.name}
            title={`${a.name} (${a.key})`}
            disabled={!started || won || (a.id === 'hint' && !p.canHint)}
            {...press(() => p.onAction(a.id))}
          >
            {a.label}
            {a.id !== 'back' && <kbd>{a.key}</kbd>}
          </button>
        ))}
      </div>
    </div>
  );
}
