import { Fragment, memo, useCallback, useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent } from 'react';
import { colLetter, nextTiles, summarize, tapsUsed, type BoardRecord, type FlashGridState } from './engine';
import { showsLabels, type LabelMode } from './settings';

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
  labels: LabelMode;
  /** The pattern stays lit until the player presses Ready. */
  unlimited: boolean;
  onReady: () => void;
}

const ARROWS: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

const MARK_TEXT: Record<Exclude<Mark, null>, string> = { lit: 'lit', found: 'right', wrong: 'wrong', missed: 'missed' };

const Cell = memo(function Cell({
  cell, grid, mark, pop, locked, labelled, onPick, onArrow,
}: {
  cell: number; grid: number; mark: Mark; pop?: 'ok' | 'bad'; locked: boolean; labelled: boolean;
  onPick: (c: number) => void; onArrow: (c: number, e: KeyboardEvent) => void;
}) {
  const r = Math.floor(cell / grid);
  const c = cell % grid;
  return (
    <button
      type="button"
      className={`fl-cell${mark ? ` is-${mark}` : ''}${pop ? ` pop-${pop}` : ''}`}
      style={{ '--r': r, '--c': c, '--d': r + c } as CSSProperties}
      data-cell={cell}
      // aria-disabled rather than disabled, so keyboard focus stays on the grid while the pattern shows.
      aria-disabled={locked}
      aria-label={`Row ${r + 1}, column ${labelled ? colLetter(c) : c + 1}${mark ? `, ${MARK_TEXT[mark]}` : ''}`}
      onPointerDown={(e) => {
        // Every tap is final, so only the main button counts (a right-click must not use one up).
        if (e.button !== 0) return;
        e.preventDefault();
        onPick(cell);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (!e.repeat) onPick(cell); // a key held down from Ready must not use up a tap
        } else onArrow(cell, e);
      }}
    />
  );
});

function statusText({ state, shown, started, won, phase, unlimited }: Props): string {
  if (won) {
    const s = summarize(state.records);
    return `Done! ${s.perfectBoards}/${s.boards} perfect · best ${s.bestTiles} tiles`;
  }
  if (!started) return 'Press Start';
  if (phase === 'show' && unlimited) return 'Memorize the tiles, then press Ready';
  if (phase === 'lead' || phase === 'show') return 'Watch…';
  if (phase === 'input') {
    const left = state.tiles - tapsUsed(state);
    return `Your turn · ${left} ${left === 1 ? 'tap' : 'taps'} left`;
  }
  if (shown) {
    const next = nextTiles(shown.tiles, shown.perfect, state.limits);
    if (shown.perfect) return `✓ Perfect!${state.over ? '' : ` Next: ${next} ${next === 1 ? 'tile' : 'tiles'}`}`;
    const n = shown.wrong.length;
    return `✗ ${n} wrong${state.over ? '' : ` · next: ${next} ${next === 1 ? 'tile' : 'tiles'}`}`;
  }
  return '';
}

export function Board(props: Props) {
  const { state, shown, started, won, phase, tap, onPick, labels, unlimited, onReady } = props;
  const gridRef = useRef<HTMLDivElement>(null);
  const grid = shown ? shown.grid : state.grid;
  const labelled = showsLabels(labels, grid);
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

  // Ready pressed with the keyboard: move focus on to the grid, as the button is about to be disabled.
  const readyClick = (detail: number) => {
    onReady();
    if (detail === 0) gridRef.current?.querySelector<HTMLButtonElement>('[data-cell="0"]')?.focus();
  };

  const boardNo = shown ? shown.board : Math.min(state.records.length + 1, state.boards);
  const tiles = shown ? shown.tiles : state.tiles;
  const tapsDone = shown ? shown.tiles : phase === 'input' ? tapsUsed(state) : 0;
  const bad = shown && !shown.perfect;

  return (
    <div className={`fl-board${won ? ' is-won' : ''}${locked ? ' is-locked' : ''}`} style={{ '--g': grid } as CSSProperties}>
      <div className="fl-top">
        <span className="qm-chip">Board {boardNo}/{state.boards}</span>
        <span className="qm-chip">{tiles} {tiles === 1 ? 'tile' : 'tiles'}</span>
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
        className={`fl-grid${labelled ? ' has-labels' : ''}${grid >= 8 ? ' is-large' : ''}${bad && !won ? ' is-wrong' : ''}`}
        role="group"
        aria-label={`Tiles, ${grid} by ${grid}`}
      >
        {labelled &&
          Array.from({ length: grid }, (_, i) => (
            <Fragment key={`label-${i}`}>
              <span className="fl-label is-col" style={{ '--c': i } as CSSProperties} aria-hidden>{colLetter(i)}</span>
              <span className="fl-label is-row" style={{ '--r': i } as CSSProperties} aria-hidden>{i + 1}</span>
            </Fragment>
          ))}
        {Array.from({ length: grid * grid }, (_, i) => (
          <Cell
            key={i}
            cell={i}
            grid={grid}
            mark={started ? markOf(i) : null}
            pop={tap?.cell === i && !shown ? tap.kind : undefined}
            locked={locked}
            labelled={labelled}
            onPick={onPick}
            onArrow={onArrow}
          />
        ))}
      </div>
      {unlimited && (
        <button type="button" className="btn primary fl-ready" disabled={!started || won || phase !== 'show'} onClick={(e) => readyClick(e.detail)}>
          Ready
        </button>
      )}
      <p className="fl-hint muted small">Tap the tiles that lit up, in any order. Arrow keys and Enter work too.</p>
    </div>
  );
}
