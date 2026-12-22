import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { CELL_H, CELL_W, COLS, FIELD_H, FIELD_W, ROWS, summarize, type Placed, type Point, type RoundResult } from './engine';
import { OBJECT_NAMES, ObjectShape, type ObjectId } from './Objects';
import type { Layout } from './settings';
import type { Guesses } from './WhereWasItGame';

export type Phase = 'study' | 'leaving' | 'place' | 'result' | 'done';

interface Props {
  phase: Phase;
  layout: Layout;
  truth: Placed[];
  tray: ObjectId[];
  guesses: Guesses;
  selected: ObjectId | null;
  cursor: Point | null;
  result: RoundResult | null;
  results: RoundResult[];
  round: number;
  rounds: number;
  left: number;
  paused: boolean;
  started: boolean;
  onSelect: (id: ObjectId) => void;
  onPlace: (id: ObjectId, p: Point) => void;
  onUnplace: (id: ObjectId) => void;
  onCheck: () => void;
  onNext: () => void;
}

const SIZE = 11;
const DRAG_PX = 6;

function Obj({ id, at, className, style }: { id: ObjectId; at: Point; className?: string; style?: CSSProperties }) {
  return (
    <g data-id={id} className={`ww-obj${className ? ` ${className}` : ''}`} transform={`translate(${at.x} ${at.y})`} style={style}>
      <g transform={`scale(${SIZE / 20})`}>
        <ObjectShape id={id} />
      </g>
    </g>
  );
}

export function Board(props: Props) {
  const { phase, layout, truth, tray, guesses, selected, cursor, result, results, round, rounds, left, paused, started, onSelect, onPlace, onUnplace, onCheck, onNext } = props;
  const svgRef = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<{ id: ObjectId; x: number; y: number; moved: boolean } | null>(null);
  const won = phase === 'done';

  const toField = (cx: number, cy: number): Point | null => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const p = new DOMPoint(cx, cy).matrixTransform(m.inverse());
    if (p.x < 0 || p.y < 0 || p.x > FIELD_W || p.y > FIELD_H) return null;
    return { x: p.x, y: p.y };
  };

  // Latest callbacks, for the window listeners of a drag.
  const cb = useRef({ onPlace, onUnplace, onSelect, toField: (_x: number, _y: number): Point | null => null });
  cb.current = { onPlace, onUnplace, onSelect, toField: (x, y) => toField(x, y) };
  const stopDrag = useRef<(() => void) | null>(null);
  useEffect(() => () => stopDrag.current?.(), []);

  /**
   * Drag: follow the pointer that started it until it lifts; a short press without moving is a tap.
   * The window listeners go on at once, so even a very quick tap is seen.
   */
  const startDrag = (id: ObjectId, e: RPointerEvent, fromField: boolean) => {
    if (phase !== 'place') return;
    e.preventDefault();
    e.stopPropagation();
    stopDrag.current?.();
    const d = { pointerId: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false };
    setDrag({ id, x: e.clientX, y: e.clientY, moved: false });
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== d.pointerId) return;
      d.moved = d.moved || Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > DRAG_PX;
      setDrag({ id, x: ev.clientX, y: ev.clientY, moved: d.moved });
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== d.pointerId) return;
      stop();
      setDrag(null);
      const c = cb.current;
      if (!d.moved) c.onSelect(id);
      else {
        const p = c.toField(ev.clientX, ev.clientY);
        if (p) c.onPlace(id, p);
        else if (fromField) c.onUnplace(id);
      }
    };
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      stopDrag.current = null;
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    stopDrag.current = stop;
  };

  const onFieldDown = (e: RPointerEvent<SVGSVGElement>) => {
    if (phase !== 'place' || !selected) return;
    const p = toField(e.clientX, e.clientY);
    if (p) onPlace(selected, p);
  };

  const s = summarize(results);
  const placing = phase === 'place';
  const showTruth = phase === 'study' || phase === 'leaving';
  const draggingId = drag?.moved ? drag.id : null;

  let prompt;
  if (!started) prompt = <>Press <strong>Start</strong>, then remember where each object is.</>;
  else if (phase === 'study') prompt = <>Remember where everything is… <strong>{left}</strong></>;
  else if (phase === 'leaving') prompt = <span className="muted">Into the tray…</span>;
  else if (placing) prompt = tray.length ? <>Put each object back: drag it, or tap it and then its spot.</> : <>All placed. Move any you like, then <strong>Check</strong>.</>;
  else if (result) prompt = <span className={result.right === result.count ? 'ww-ok' : 'ww-bad'}>{result.right} of {result.count} in the right place · +{result.points}</span>;

  return (
    <div className={`ww-board${won ? ' is-won' : ''}`}>
      <div className="ww-top">
        <span className="qm-chip">
          Round {Math.min(round, rounds)}/{rounds}
        </span>
        <span className="qm-chip">{truth.length} objects</span>
      </div>
      <div className={`ww-field-wrap${paused ? ' is-paused' : ''}`}>
        <svg
          ref={svgRef}
          className={`ww-field is-${layout}${placing && selected ? ' is-armed' : ''}`}
          viewBox={`0 0 ${FIELD_W} ${FIELD_H}`}
          role="img"
          aria-label="Board"
          onPointerDown={onFieldDown}
        >
          <rect className="ww-ground" x="0" y="0" width={FIELD_W} height={FIELD_H} rx="3" />
          {layout === 'grid' &&
            Array.from({ length: COLS * ROWS }, (_, i) => (
              <rect key={i} className="ww-cell" x={(i % COLS) * CELL_W + 1} y={Math.floor(i / COLS) * CELL_H + 1} width={CELL_W - 2} height={CELL_H - 2} rx="2" />
            ))}
          {showTruth && truth.map((t, i) => <Obj key={t.id} id={t.id} at={t.at} className={phase === 'leaving' ? 'is-leaving' : 'is-in'} style={{ '--i': i } as CSSProperties} />)}
          {(placing || phase === 'result') &&
            Object.entries(guesses).map(([id, g]) =>
              draggingId === id ? null : (
                <g
                  key={id}
                  className={`ww-placed${selected === id ? ' is-selected' : ''}`}
                  onPointerDown={(e) => startDrag(id as ObjectId, e, true)}
                  role="button"
                  aria-label={`${OBJECT_NAMES[id as ObjectId]}, placed`}
                >
                  <circle cx={g.at.x} cy={g.at.y} r={SIZE * 0.62} className="ww-hit" />
                  <Obj id={id as ObjectId} at={g.at} />
                </g>
              ),
            )}
          {phase === 'result' &&
            result?.objects.map((o) =>
              o.right ? (
                <circle key={o.id} cx={o.guess.x} cy={o.guess.y} r={SIZE * 0.66} className="ww-ring is-ok" />
              ) : (
                <g key={o.id}>
                  <line x1={o.guess.x} y1={o.guess.y} x2={o.truth.x} y2={o.truth.y} className="ww-miss-line" />
                  <circle cx={o.guess.x} cy={o.guess.y} r={SIZE * 0.66} className="ww-ring is-bad" />
                  <Obj id={o.id} at={o.truth} className="is-ghost" />
                </g>
              ),
            )}
          {won && truth.map((t, i) => <Obj key={t.id} id={t.id} at={t.at} className="is-home" style={{ '--i': i } as CSSProperties} />)}
          {cursor && (layout === 'grid' ? <rect className="ww-cursor" x={cursor.x - CELL_W / 2 + 1} y={cursor.y - CELL_H / 2 + 1} width={CELL_W - 2} height={CELL_H - 2} rx="2" /> : <circle className="ww-cursor" cx={cursor.x} cy={cursor.y} r={SIZE * 0.7} />)}
        </svg>
      </div>
      <p className="ww-prompt" aria-live="polite">
        {prompt}
      </p>
      <div className="ww-tray" aria-label="Tray">
        {placing &&
          tray.map((id, i) => (
            <button
              key={id}
              type="button"
              className={`ww-tray-item${selected === id ? ' is-selected' : ''}${draggingId === id ? ' is-dragging' : ''}`}
              aria-label={`${OBJECT_NAMES[id]} (${i + 1})`}
              aria-pressed={selected === id}
              onPointerDown={(e) => startDrag(id, e, false)}
              onClick={(e) => {
                // Keyboard activation (pointer taps are handled on pointer-down).
                if (e.detail === 0) onSelect(id);
              }}
            >
              <svg viewBox="-11 -11 22 22" aria-hidden>
                <ObjectShape id={id} />
              </svg>
              <span className="ww-key">{i + 1}</span>
            </button>
          ))}
        {placing && !tray.length && (
          <button type="button" className="btn primary" onClick={onCheck}>
            Check
          </button>
        )}
        {phase === 'result' && (
          <button type="button" className="btn" onClick={onNext}>
            {round >= rounds ? 'Finish' : 'Next round'} →
          </button>
        )}
        {won && (
          <p className="ww-ok">
            {s.right} of {s.placed} objects put back · most in a perfect round: {s.bestPerfect || '—'}
          </p>
        )}
      </div>
      {drag?.moved && (
        <svg className="ww-ghost" viewBox="-11 -11 22 22" style={{ left: drag.x, top: drag.y }} aria-hidden>
          <ObjectShape id={drag.id} />
        </svg>
      )}
      <p className="muted small ww-hint" hidden={!placing}>
        Keys: 1–9 pick from the tray · arrows move the marker · Enter places (or checks) · Backspace takes back.
      </p>
    </div>
  );
}
