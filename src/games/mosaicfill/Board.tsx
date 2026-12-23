import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { clampAt, coverage, key, size, type Cell, type Placement, type Puzzle } from './engine';

export const PIECE_COLORS = ['#e8590c', '#1c7ed6', '#2f9e44', '#ae3ec9', '#f08c00', '#d6336c', '#0c8599', '#5f3dc4'];

interface Drag {
  id: number;
  cells: Cell[];
  /** Grab point inside the piece, in cells. */
  grab: [number, number];
  x: number;
  y: number;
  sx: number;
  sy: number;
  moved: boolean;
  /** Cell size to draw the dragged piece at. */
  cell: number;
}

interface Props {
  puzzle: Puzzle;
  placements: Placement[];
  selected: number | null;
  active: boolean;
  solved: boolean;
  canRotate: boolean;
  canFlip: boolean;
  onPlace: (id: number, cells: Cell[], at: Cell | null) => void;
  onSelect: (id: number) => void;
  onTurn: (how: 'rotate' | 'flip') => void;
  onTray: () => void;
}

const TRAY_CELL = 24;

function Shape({ cells, cell, color, onDown, className, style }: { cells: Cell[]; cell: number; color: string; onDown?: (e: React.PointerEvent, c: Cell) => void; className?: string; style?: CSSProperties }) {
  const s = size(cells);
  return (
    <div className={`mf-shape ${className ?? ''}`} style={{ width: s.w * cell, height: s.h * cell, ...style }}>
      {cells.map(([x, y]) => (
        <span key={key(x, y)} className="mf-cell" style={{ left: x * cell, top: y * cell, width: cell, height: cell, background: color }} onPointerDown={onDown ? (e) => onDown(e, [x, y]) : undefined} />
      ))}
    </div>
  );
}

export function Board({ puzzle: p, placements, selected, active, solved, canRotate, canFlip, onPlace, onSelect, onTurn, onTray }: Props) {
  const boardRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  dragRef.current = drag;
  const cov = coverage(p, placements);

  const cellPx = () => (boardRef.current ? boardRef.current.getBoundingClientRect().width / p.w : 40);

  const begin = (e: React.PointerEvent, pl: Placement, c: Cell) => {
    if (!active || solved || e.button !== 0) return;
    e.preventDefault();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const grab: [number, number] = [c[0] + (e.clientX - r.left) / r.width, c[1] + (e.clientY - r.top) / r.height];
    setDrag({ id: pl.id, cells: pl.cells, grab, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, cell: cellPx() });
  };

  const dragging = drag !== null;
  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      setDrag({ ...d, x: e.clientX, y: e.clientY, moved: d.moved || Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6 });
    };
    const up = (e: PointerEvent) => {
      const d = dragRef.current;
      setDrag(null);
      if (!d) return;
      if (!d.moved) return onSelect(d.id);
      const rect = boardRef.current!.getBoundingClientRect();
      const cell = rect.width / p.w;
      const px = (e.clientX - rect.left) / cell;
      const py = (e.clientY - rect.top) / cell;
      // Dropped over the board (or just off its edge): snap to the nearest cell and keep it inside.
      const near = px > -0.6 && py > -0.6 && px < p.w + 0.6 && py < p.h + 0.6;
      onSelect(d.id);
      onPlace(d.id, d.cells, near ? clampAt(p, d.cells, [Math.round(px - d.grab[0]), Math.round(py - d.grab[1])]) : null);
    };
    // R / F while dragging turn the piece around the grab point.
    const keyTurn = (e: KeyboardEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const k = e.key.toLowerCase();
      const s = size(d.cells);
      if (k === 'r' && canRotate) {
        e.preventDefault();
        e.stopPropagation();
        setDrag({ ...d, cells: d.cells.map(([x, y]) => [s.h - 1 - y, x] as Cell).sort((a, b) => a[1] - b[1] || a[0] - b[0]), grab: [s.h - d.grab[1], d.grab[0]] });
      } else if (k === 'f' && canFlip) {
        e.preventDefault();
        e.stopPropagation();
        setDrag({ ...d, cells: d.cells.map(([x, y]) => [s.w - 1 - x, y] as Cell).sort((a, b) => a[1] - b[1] || a[0] - b[0]), grab: [s.w - d.grab[0], d.grab[1]] });
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', keyTurn, true);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', keyTurn, true);
    };
  }, [dragging, p, onPlace, onSelect, canRotate, canFlip]);

  const inTray = placements.filter((pl) => !pl.at);
  const sel = placements.find((pl) => pl.id === selected);

  return (
    <div className={`mf-wrap${solved ? ' is-solved' : ''}`}>
      <div className="mf-board" ref={boardRef} style={{ '--w': p.w, '--h': p.h } as CSSProperties}>
        {p.outline.map(([x, y]) => (
          <span key={key(x, y)} className="mf-slot" style={{ '--x': x, '--y': y } as CSSProperties} />
        ))}
        {placements
          .filter((pl) => pl.at && pl.id !== drag?.id)
          .map((pl) =>
            pl.cells.map(([x, y]) => {
              const ax = x + pl.at![0];
              const ay = y + pl.at![1];
              const k = key(ax, ay);
              const bad = cov.overlaps.has(k) ? ' is-overlap' : cov.outside.has(k) ? ' is-outside' : '';
              return (
                <span
                  key={`${pl.id}-${k}`}
                  className={`mf-placed${bad}${pl.id === selected ? ' is-selected' : ''}`}
                  style={{ '--x': ax, '--y': ay, '--i': pl.id, background: PIECE_COLORS[pl.id] } as CSSProperties}
                  onPointerDown={(e) => begin(e, pl, [x, y])}
                />
              );
            }),
          )}
      </div>

      <div className="mf-tools">
        <button type="button" className="btn" disabled={!active || solved || !sel || !canRotate} onClick={() => onTurn('rotate')}>
          ⟳ Rotate <kbd>R</kbd>
        </button>
        <button type="button" className="btn" disabled={!active || solved || !sel || !canFlip} onClick={() => onTurn('flip')}>
          ⇋ Flip <kbd>F</kbd>
        </button>
        <button type="button" className="btn" disabled={!active || solved || !sel?.at} onClick={onTray}>
          Back to tray
        </button>
      </div>

      <div className="mf-tray" aria-label="Pieces">
        {inTray.length === 0 && !solved && <span className="muted small">All pieces are on the board. Red cells overlap or stick out; fill every grey cell.</span>}
        {placements.map((pl) =>
          pl.at ? null : (
            <div key={pl.id} className={`mf-tray-item${pl.id === selected ? ' is-selected' : ''}${pl.id === drag?.id ? ' is-lifted' : ''}`}>
              <span className="mf-num">{pl.id + 1}</span>
              <Shape cells={pl.cells} cell={TRAY_CELL} color={PIECE_COLORS[pl.id]} onDown={(e, c) => begin(e, pl, c)} />
            </div>
          ),
        )}
      </div>

      {drag && (
        <Shape
          className="mf-dragging"
          cells={drag.cells}
          cell={drag.cell}
          color={PIECE_COLORS[drag.id]}
          style={{ left: drag.x - drag.grab[0] * drag.cell, top: drag.y - drag.grab[1] * drag.cell }}
        />
      )}
    </div>
  );
}
