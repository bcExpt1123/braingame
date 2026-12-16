import type { CSSProperties, ReactNode } from 'react';
import type { Phase } from './TurnedMapGame';
import { currentItem, isTaken, summarize, type Cell, type Kind, type Round, type TurnedMapState } from './engine';

interface Props {
  state: TurnedMapState;
  round: Round | undefined;
  phase: Phase;
  studyLeftMs: number;
  started: boolean;
  paused: boolean;
  won: boolean;
  onCell: (cell: Cell) => void;
  onReady: () => void;
}

/** The field is 240 × 240; the map is a 150-unit square in the middle, so it fits at any angle. */
const VIEW = 240;
const MAP = 150;
const ORIGIN = (VIEW - MAP) / 2;

/** A shape of radius ~1, centered on (0, 0). */
function shapePath(kind: Kind): string {
  switch (kind) {
    case 'circle':
      return 'M1,0 A1,1 0 1 1 -1,0 A1,1 0 1 1 1,0 Z';
    case 'square':
      return 'M-.82,-.82 H.82 V.82 H-.82 Z';
    case 'triangle':
      return 'M0,-1 L.95,.78 H-.95 Z';
    case 'star': {
      const pts = Array.from({ length: 10 }, (_, i) => {
        const r = i % 2 ? 0.45 : 1.05;
        const a = (Math.PI / 5) * i - Math.PI / 2;
        return `${(r * Math.cos(a)).toFixed(3)},${(r * Math.sin(a)).toFixed(3)}`;
      });
      return `M${pts.join(' L')} Z`;
    }
    case 'diamond':
      return 'M0,-1.05 L.8,0 L0,1.05 L-.8,0 Z';
    case 'hexagon': {
      const pts = Array.from({ length: 6 }, (_, i) => `${Math.cos((Math.PI / 3) * i).toFixed(3)},${Math.sin((Math.PI / 3) * i).toFixed(3)}`);
      return `M${pts.join(' L')} Z`;
    }
    case 'plus':
      return 'M-.32,-1 H.32 V-.32 H1 V.32 H.32 V1 H-.32 V.32 H-1 V-.32 H-.32 Z';
    case 'drop':
      return 'M0,-1.05 C.45,-.45 .82,0 .82,.3 A.82,.82 0 1 1 -.82,.3 C-.82,0 -.45,-.45 0,-1.05 Z';
  }
}

/** An item glyph, `size` units across, kept upright when the map turns (`angle` is undone). */
export function Glyph({ kind, size, angle = 0, className, style }: { kind: Kind; size: number; angle?: number; className?: string; style?: CSSProperties }) {
  return (
    <g className={`tm-glyph is-${kind}${className ? ` ${className}` : ''}`} style={style}>
      <path d={shapePath(kind)} transform={`rotate(${-angle}) scale(${size / 2})`} />
    </g>
  );
}

/** A small inline picture of one item, for text. */
function GlyphIcon({ kind }: { kind: Kind }) {
  return (
    <svg className="tm-icon" viewBox="-1.3 -1.3 2.6 2.6" aria-hidden>
      <Glyph kind={kind} size={2} />
    </svg>
  );
}

export function Board({ state, round, phase, studyLeftMs, started, paused, won, onCell, onReady }: Props) {
  const g = state.grid;
  const cs = MAP / g;
  const angle = round && phase !== 'study' && phase !== 'hold' ? round.angle : 0;
  const playing = started && !paused && !won;
  const record = (phase === 'feedback' || phase === 'done') && round ? state.records[state.index] : undefined;
  const asking = phase === 'place' && playing ? currentItem(state) : undefined;
  const s = won ? summarize(state) : null;
  const center = (c: Cell) => ({ x: ORIGIN + (c.col + 0.5) * cs, y: ORIGIN + (c.row + 0.5) * cs });
  const placedKinds = round && phase === 'place' ? state.answers.map((a, k) => ({ cell: a, kind: round.items[round.order[k]].kind })) : [];

  let message: ReactNode = null;
  if (paused) message = <span className="muted">Paused</span>;
  else if (!started) message = <span className="muted">Learn where the items sit. The map then turns: put them back.</span>;
  else if (phase === 'study' && round)
    message = (
      <span className="tm-study">
        Remember where the {round.items.length} items sit · {Math.ceil(studyLeftMs / 1000)} s
        <button type="button" className="btn small" onClick={onReady}>
          Ready
        </button>
      </span>
    );
  else if (phase === 'turn') message = <span className="muted">The map turns…</span>;
  else if (asking)
    message = (
      <span className="tm-ask" key={state.answers.length}>
        Where was the <GlyphIcon kind={asking.kind} /> {asking.kind}?
      </span>
    );
  else if (record && !won)
    message = (
      <span className={`tm-result${record.perfect ? ' is-perfect' : ''}`}>
        {record.perfect ? 'Perfect!' : `${record.correct} of ${record.placements.length} right`}
      </span>
    );

  return (
    <div className={`tm-board${won ? ' is-won' : ''}`}>
      <div className="tm-progress" aria-hidden>
        <span style={{ '--p': state.records.length / state.rounds.length } as CSSProperties} />
      </div>
      <div className="tm-stage">
        <svg className="tm-field" viewBox={`0 0 ${VIEW} ${VIEW}`} role="group" aria-label={phase === 'place' ? 'The turned map: pick the cell where the item was' : 'The map'}>
          <g className={`tm-map${phase === 'turn' ? ' is-turning' : ''}`} style={{ transform: `rotate(${angle}deg)` }}>
            {/* The north marker turns with the map, so you can see how far it turned. */}
            <g className="tm-north" transform={`translate(${VIEW / 2} ${ORIGIN - 4})`}>
              <path d="M-9,0 L0,-13 L9,0 Z" />
              <text y="-3.2" transform={`rotate(${-angle} 0 -5)`}>
                N
              </text>
            </g>
            <rect className="tm-edge" x={ORIGIN} y={ORIGIN - 3} width={MAP} height={3} />
            {Array.from({ length: g * g }, (_, i) => {
              const cell = { row: Math.floor(i / g), col: i % g };
              const taken = phase === 'place' && isTaken(state, cell);
              const pickable = !!asking && !taken;
              return (
                <rect
                  key={i}
                  className={`tm-cell${pickable ? ' is-pickable' : ''}`}
                  x={ORIGIN + cell.col * cs}
                  y={ORIGIN + cell.row * cs}
                  width={cs}
                  height={cs}
                  style={{ '--d': cell.row + cell.col } as CSSProperties}
                  role={pickable ? 'button' : undefined}
                  tabIndex={pickable ? 0 : undefined}
                  aria-label={pickable ? `Row ${cell.row + 1}, column ${cell.col + 1}` : undefined}
                  onPointerDown={
                    pickable
                      ? (e) => {
                          e.preventDefault();
                          onCell(cell);
                        }
                      : undefined
                  }
                  onKeyDown={
                    pickable
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onCell(cell);
                          }
                        }
                      : undefined
                  }
                />
              );
            })}
            <rect className="tm-frame" x={ORIGIN} y={ORIGIN} width={MAP} height={MAP} rx="3" />

            {phase === 'study' &&
              round?.items.map((it) => {
                const p = center(it.cell);
                return (
                  <g key={it.kind} transform={`translate(${p.x} ${p.y})`}>
                    <Glyph kind={it.kind} size={cs * 0.62} className="tm-in" />
                  </g>
                );
              })}

            {placedKinds.map(({ cell, kind }) => {
              const p = center(cell);
              return (
                <g key={kind} transform={`translate(${p.x} ${p.y})`}>
                  <Glyph kind={kind} size={cs * 0.62} angle={angle} className="tm-placed" />
                </g>
              );
            })}

            {record?.placements.map((pl, k) => {
              const a = center(pl.answer);
              const c = center(pl.cell);
              return (
                <g key={pl.kind} className={`tm-reveal is-${pl.correct ? 'right' : 'wrong'}`} style={{ '--i': k } as CSSProperties}>
                  {!pl.correct && (
                    <>
                      <line className="tm-miss-line" x1={a.x} y1={a.y} x2={c.x} y2={c.y} />
                      <g transform={`translate(${c.x} ${c.y})`}>
                        <Glyph kind={pl.kind} size={cs * 0.62} angle={angle} className="tm-ghost" />
                      </g>
                    </>
                  )}
                  <g transform={`translate(${a.x} ${a.y})`}>
                    <circle className="tm-ring" r={cs * 0.44} />
                    <Glyph kind={pl.kind} size={cs * 0.62} angle={angle} />
                  </g>
                </g>
              );
            })}
          </g>
        </svg>
        {won && s ? (
          <div className="tm-done">
            <strong>Done!</strong>
            <span className="muted small">
              {s.correct}/{s.items} items right ({s.accuracy}%) · {s.perfectRounds} perfect round{s.perfectRounds === 1 ? '' : 's'}
              {s.correct < s.items ? ` · misses ${s.avgMissCells} cells off on average` : ''}
            </span>
          </div>
        ) : (
          <div className="tm-status" aria-live="polite">
            {message}
          </div>
        )}
      </div>
      <div className="tm-rounds" aria-label={`Rounds: ${state.records.map((r) => `${r.correct}/${r.placements.length}`).join(', ') || 'none yet'}`}>
        {state.rounds.map((r, i) => {
          const rec = state.records[i];
          const share = rec ? rec.correct / rec.placements.length : 0;
          return (
            <span
              key={i}
              className={`tm-pip${rec ? (rec.perfect ? ' is-perfect' : rec.correct ? ' is-part' : ' is-none') : ''}${i === state.index && !won ? ' is-now' : ''}`}
              style={{ '--share': share, '--i': i } as CSSProperties}
              title={rec ? `Round ${i + 1}: turned ${r.angle}°, ${rec.correct}/${rec.placements.length} right` : `Round ${i + 1}`}
            />
          );
        })}
      </div>
      <p className="tm-hint muted small">
        The <strong>N</strong> marker shows which way is the map’s top. Tap a cell (or Tab to it and press Enter) to put each item back. Enter or Space ends the study time early.
      </p>
    </div>
  );
}

