import type { CSSProperties } from 'react';
import { bits, fuelLeft, isSolved, isStuck, xy, type Drive, type Puzzle } from './engine';

export const CRATE_COLORS = ['#e8590c', '#1c7ed6', '#2f9e44', '#ae3ec9', '#f08c00', '#d6336c'];
const STEP = 64;
const PAD = 36;

interface Props {
  puzzle: Puzzle;
  drive: Drive;
  index: number;
  total: number;
  /** Junctions driven through, oldest first, for the trail. */
  trail: number[];
  finished: boolean;
  active: boolean;
  onMove: (to: number) => void;
  onUndo: () => void;
  onRestart: () => void;
  onNext: () => void;
}

export function Board({ puzzle: p, drive: d, index, total, trail, finished, active, onMove, onUndo, onRestart, onNext }: Props) {
  const at = (id: number) => {
    const { x, y } = xy(p, id);
    return { cx: PAD + x * STEP, cy: PAD + y * STEP };
  };
  const width = PAD * 2 + (p.w - 1) * STEP;
  const height = PAD * 2 + (p.h - 1) * STEP;
  const solved = isSolved(p, d);
  const stuck = isStuck(p, d);
  const left = fuelLeft(p, d);
  const canDrive = active && !solved && !stuck;
  const van = at(d.pos);
  const cap = p.capacity === 0 ? p.items.length : p.capacity;
  const roads: [number, number][] = [];
  p.adj.forEach((ns, a) => ns.forEach((b) => a < b && roads.push([a, b])));
  const trailPts = trail.map((id) => at(id)).map(({ cx, cy }) => `${cx},${cy}`).join(' ');

  return (
    <div className={`pr-board${solved ? ' is-solved' : ''}${finished ? ' is-won' : ''}`}>
      <div className="pr-top">
        <span className="pr-chip">
          Map {Math.min(index + 1, total)}/{total}
        </span>
        <div className={`pr-fuel${left <= 2 && !solved ? ' is-low' : ''}`} aria-label={`Fuel ${left} of ${p.budget}`}>
          <span className="pr-fuel-label">⛽ {left}</span>
          <span className="pr-fuel-bar">
            <span style={{ '--p': left / p.budget } as CSSProperties} />
          </span>
          <span className="muted small">/ {p.budget}</span>
        </div>
        <span className="pr-cargo" aria-label={`Van: ${bits(d.carried)} of ${p.capacity === 0 ? 'any number' : cap}`}>
          {Array.from({ length: cap }, (_, slot) => {
            const loaded = p.items.map((_, i) => i).filter((i) => d.carried & (1 << i));
            const i = loaded[slot];
            return <i key={slot} className={i === undefined ? 'is-empty' : ''} style={i === undefined ? undefined : ({ background: CRATE_COLORS[i] } as CSSProperties)} />;
          })}
        </span>
      </div>

      <svg className="pr-map" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Road map">
        {roads.map(([a, b]) => {
          const A = at(a);
          const B = at(b);
          return (
            <g key={`${a}-${b}`}>
              <line className="pr-road" x1={A.cx} y1={A.cy} x2={B.cx} y2={B.cy} />
              <line className="pr-road-mid" x1={A.cx} y1={A.cy} x2={B.cx} y2={B.cy} />
            </g>
          );
        })}
        {trail.length > 1 && <polyline className="pr-trail" points={trailPts} />}
        {p.adj.map((_, id) => (
          <circle key={id} className="pr-junction" {...at(id)} r="5" />
        ))}
        {/* Home */}
        {(() => {
          const { cx, cy } = at(p.home);
          return (
            <g className="pr-home">
              <path d={`M${cx - 23} ${cy - 6} L${cx} ${cy - 30} L${cx + 23} ${cy - 6} V${cy + 19} H${cx - 23} Z`} />
              <rect x={cx - 5} y={cy + 9} width="10" height="10" className="pr-door" />
              {p.items.map((_, i) =>
                d.delivered & (1 << i) ? <rect key={i} className="pr-home-crate" x={cx - 20 + (i % 6) * 7} y={cy + 22} width="6" height="6" fill={CRATE_COLORS[i]} /> : null,
              )}
            </g>
          );
        })()}
        {/* Crates waiting */}
        {p.items.map((node, i) =>
          d.carried & (1 << i) || d.delivered & (1 << i) ? null : (
            <g key={i} className="pr-crate">
              <rect x={at(node).cx - 11} y={at(node).cy - 11} width="22" height="22" rx="4" fill={CRATE_COLORS[i]} />
              <path d={`M${at(node).cx - 11} ${at(node).cy} h22 M${at(node).cx} ${at(node).cy - 11} v22`} className="pr-crate-tape" />
            </g>
          ),
        )}
        {/* Where the van can go next */}
        {canDrive &&
          p.adj[d.pos].map((to) => (
            <circle
              key={to}
              className="pr-target"
              {...at(to)}
              r="22"
              role="button"
              aria-label={`Drive to junction ${xy(p, to).x + 1}, ${xy(p, to).y + 1}`}
              onPointerDown={(e) => {
                e.preventDefault();
                onMove(to);
              }}
            />
          ))}
        <g className="pr-van" style={{ transform: `translate(${van.cx}px, ${van.cy}px)` } as CSSProperties} key={solved ? 'won' : 'van'}>
          <g className="pr-van-body">
            <rect x="-15" y="-10" width="30" height="16" rx="5" />
            <rect x="4" y="-7" width="8" height="6" rx="1.5" className="pr-window" />
            <circle cx="-8" cy="7" r="4" className="pr-wheel" />
            <circle cx="8" cy="7" r="4" className="pr-wheel" />
          </g>
        </g>
      </svg>

      <div className="pr-controls">
        <button type="button" className="btn" onClick={onUndo} disabled={!active || solved || d.history.length === 0}>
          ↶ Undo <kbd>U</kbd>
        </button>
        <button type="button" className="btn" onClick={onRestart} disabled={!active || solved || d.history.length === 0}>
          Restart map <kbd>R</kbd>
        </button>
      </div>

      {solved && !finished && (
        <div className="pr-banner is-good">
          <strong>All home!</strong> Used {d.fuelUsed} of {p.budget} fuel (shortest possible: {p.optimal}).
          <button type="button" className="btn primary" onClick={onNext} autoFocus>
            {index + 1 < total ? 'Next map' : 'Finish'} <kbd>Enter</kbd>
          </button>
        </div>
      )}
      {stuck && (
        <div className="pr-banner is-bad">
          <strong>Out of fuel.</strong> Undo a few moves or restart the map.
        </div>
      )}
      {finished && <p className="pr-done">All maps cleared! 🚚</p>}
      {!solved && !stuck && !finished && (
        <p className="muted small pr-hint">Tap a ringed junction or use the arrow keys. Crates load when there’s room; driving home unloads them.</p>
      )}
    </div>
  );
}
