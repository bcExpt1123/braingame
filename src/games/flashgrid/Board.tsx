import { memo, useCallback, useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent } from 'react';
import { nextTiles, summarize, tapsUsed, type BoardRecord, type FlashGridState } from './engine';

export type Phase = 'lead' | 'show' | 'input' | 'feedback' | 'done';

/** Last cell tapped. A cell can be tapped only once per board, so its pop never has to replay. */
export interface Tap {
  cell: number;
  kind: 'ok' | 'bad';
  key: number;
}

type Mark = 'lit' | 'found' | 'wrong' | 'missed' | null;

interface Props {
  state: FlashGridState;
  /** The board that just ended, shown with its answer; null while a board is in play. */
  shown: BoardRecord | null;
  /** False before Start. */
  started: boolean;
  won: boolean;
  phase: Phase;
  tap: Tap | null;
  onPick: (cell: number) => void;
}

const ARROWS: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

const MARK_TEXT: Record<Exclude<Mark, null>, string> = { lit: 'lit', found: 'right', wrong: 'wrong', missed: 'missed' };

const Cell = memo(function Cell({
  cell, grid, mark, pop, locked, onPick, onArrow,
}: {
  cell: number; grid: number; mark: Mark; pop?: 'ok' | 'bad'; locked: boolean;
  onPick: (c: number) => void; onArrow: (c: number, e: KeyboardEvent) => void;
}) {
  const r = Math.floor(cell / grid);
  const c = cell % grid;
  return (
    <button
      type="button"
      className={`fl-cell${mark ? ` is-${mark}` : ''}${pop ? ` pop-${pop}` : ''}`}
      style={{ '--d': r + c } as CSSProperties}
      data-cell={cell}
      // aria-disabled rather than disabled, so keyboard focus stays on the grid while the pattern shows.
      aria-disabled={locked}
      aria-label={`Row ${r + 1}, column ${c + 1}${mark ? `, ${MARK_TEXT[mark]}` : ''}`}
      onPointerDown={(e) => {
        // Every tap is final, so only the main button counts (a right-click must not use one up).
        if (e.button !== 0) return;
        e.preventDefault();
        onPick(cell);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPick(cell);
        } else onArrow(cell, e);
      }}
    />
  );
});

function statusText({ state, shown, started, won, phase }: Props): string {
  if (won) {
    const s = summarize(state.records);
    return `Done! ${s.perfectBoards}/${s.boards} perfect · best ${s.bestTiles} tiles`;
  }
  if (!started) return 'Press Start';
  if (phase === 'lead' || phase === 'show') return 'Watch…';
  if (phase === 'input') {
    const left = state.tiles - tapsUsed(state);
    return `Your turn · ${left} ${left === 1 ? 'tap' : 'taps'} left`;
  }
  if (shown) {
    const next = nextTiles(shown.tiles, shown.perfect);
    if (shown.perfect) return `✓ Perfect!${state.over ? '' : ` Next: ${next} tiles`}`;
    const n = shown.wrong.length;
    return `✗ ${n} wrong${state.over ? '' : ` · next: ${next} tiles`}`;
  }
  return '';
}

export function Board(props: Props) {
  const { state, shown, started, won, phase, tap, onPick } = props;
  const gridRef = useRef<HTMLDivElement>(null);
  const grid = shown ? shown.grid : state.grid;
  const locked = !started || won || phase !== 'input';

  const markOf = (cell: number): Mark => {
    if (shown) {
      if (shown.found.includes(cell)) return 'found';
      if (shown.wrong.includes(cell)) return 'wrong';
      return shown.pattern.includes(cell) ? 'missed' : null;
    }
    if (phase === 'show' && state.pattern.includes(cell)) return 'lit';
    if (phase === 'input') {
      if (state.found.includes(cell)) return 'found';
      if (state.wrong.includes(cell)) return 'wrong';
    }
    return null;
  };

  // Arrow keys move focus between tiles.
  const onArrow = useCallback(
    (cell: number, e: KeyboardEvent) => {
      const step = ARROWS[e.key];
      if (!step) return;
      e.preventDefault();
      const r = Math.min(grid - 1, Math.max(0, Math.floor(cell / grid) + step[0]));
      const c = Math.min(grid - 1, Math.max(0, (cell % grid) + step[1]));
      gridRef.current?.querySelector<HTMLButtonElement>(`[data-cell="${r * grid + c}"]`)?.focus();
    },
    [grid],
  );

  // When the grid grows, keep keyboard focus on the same row and column rather than the same index.
  const prevGrid = useRef(grid);
  useLayoutEffect(() => {
    const before = prevGrid.current;
    prevGrid.current = grid;
    if (before === grid) return;
    const focused = document.activeElement as HTMLElement | null;
    if (!focused || !gridRef.current?.contains(focused) || focused.dataset.cell == null) return;
    const old = Number(focused.dataset.cell);
    const r = Math.min(grid - 1, Math.floor(old / before));
    const c = Math.min(grid - 1, old % before);
    gridRef.current.querySelector<HTMLButtonElement>(`[data-cell="${r * grid + c}"]`)?.focus();
  }, [grid]);

  const boardNo = shown ? shown.board : Math.min(state.records.length + 1, state.boards);
  const tiles = shown ? shown.tiles : state.tiles;
  const tapsDone = shown ? shown.tiles : phase === 'input' ? tapsUsed(state) : 0;
  const bad = shown && !shown.perfect;

  return (
    <div className={`fl-board${won ? ' is-won' : ''}${locked ? ' is-locked' : ''}`} style={{ '--g': grid } as CSSProperties}>
      <div className="fl-top">
        <span className="qm-chip">Board {boardNo}/{state.boards}</span>
        <span className="qm-chip">{tiles} tiles</span>
      </div>
      <p className={`fl-status${shown && !won ? (shown.perfect ? ' is-ok' : ' is-bad') : ''}`} aria-live="polite">
        {statusText(props)}
      </p>
      <div className="fl-dots" aria-hidden>
        {Array.from({ length: won ? 0 : tiles }, (_, i) => (
          <span key={i} className={i < tapsDone ? 'is-used' : undefined} />
        ))}
      </div>
      <div
        ref={gridRef}
        className={`fl-grid${bad && !won ? ' is-wrong' : ''}`}
        role="group"
        aria-label={`Tiles, ${grid} by ${grid}`}
      >
        {Array.from({ length: grid * grid }, (_, i) => (
          <Cell
            key={i}
            cell={i}
            grid={grid}
            mark={started ? markOf(i) : null}
            pop={tap?.cell === i && !shown ? tap.kind : undefined}
            locked={locked}
            onPick={onPick}
            onArrow={onArrow}
          />
        ))}
      </div>
      <p className="fl-hint muted small">Tap the tiles that lit up, in any order. Arrow keys and Enter work too.</p>
    </div>
  );
}
