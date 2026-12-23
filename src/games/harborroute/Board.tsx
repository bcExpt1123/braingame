import type { CSSProperties } from 'react';
import { canStep, patrolAt, rc, type Cell, type Puzzle } from './engine';

const S = 56;
const PATROL_COLORS = ['#e03131', '#f76707', '#c2255c', '#9c36b5'];

interface Props {
  puzzle: Puzzle;
  plan: Cell[];
  /** Turn the patrols are drawn at. */
  viewT: number;
  /** Where the boat is drawn: during a run, the turn reached; else the end of the plan. */
  boatT: number;
  mode: 'edit' | 'run' | 'caught' | 'docked';
  caughtBy: number | null;
  active: boolean;
  onCell: (c: Cell) => void;
}

export function Board({ puzzle: p, plan, viewT, boatT, mode, caughtBy, active, onCell }: Props) {
  const px = (c: Cell) => {
    const { r, c: col } = rc(p.size, c);
    return { x: col * S + S / 2, y: r * S + S / 2 };
  };
  const route = [p.start, ...plan];
  const boatCell = route[Math.min(boatT, route.length - 1)];
  const boat = px(boatCell);
  const W = p.size * S;
  const editing = mode === 'edit' && active;
  const end = route[route.length - 1];
  const options = editing ? [end, ...[end - p.size, end + p.size, end - 1, end + 1]].filter((c) => c >= 0 && c < p.size * p.size && canStep(p, plan, c)) : [];
  // Waits: how many turns the plan stays on a cell in a row.
  const waits = new Map<number, number>();
  route.forEach((c, i) => i > 0 && c === route[i - 1] && waits.set(i, (waits.get(i - 1) ?? 0) + 1));

  return (
    <svg className={`hr-map${mode === 'docked' ? ' is-docked' : ''}${mode === 'caught' ? ' is-caught' : ''}`} viewBox={`0 0 ${W} ${W}`} role="img" aria-label="Harbor">
      <defs>
        <pattern id="hr-waves" width="28" height="14" patternUnits="userSpaceOnUse">
          <path d="M0 10 q7 -5 14 0 t14 0" fill="none" stroke="rgb(255 255 255 / .25)" strokeWidth="1.5" />
        </pattern>
      </defs>
      <rect width={W} height={W} className="hr-water" />
      <rect width={W} height={W} fill="url(#hr-waves)" />
      {Array.from({ length: p.size - 1 }, (_, i) => (
        <g key={i} className="hr-gridline">
          <line x1={(i + 1) * S} y1="0" x2={(i + 1) * S} y2={W} />
          <line x1="0" y1={(i + 1) * S} x2={W} y2={(i + 1) * S} />
        </g>
      ))}
      {[...p.rocks].map((c) => {
        const { x, y } = px(c);
        return <path key={c} className="hr-rock" d={`M${x - 20} ${y + 8} q-2 -18 12 -22 q14 -8 22 6 q8 14 -4 22 q-16 8 -30 -6 z`} />;
      })}
      {/* Dock and start */}
      {(() => {
        const { x, y } = px(p.dock);
        return (
          <g className="hr-dock">
            <rect x={x - 6} y={y - 22} width={S / 2 + 6} height="44" rx="3" />
            {[-14, -4, 6, 16].map((d) => (
              <line key={d} x1={x - 6} x2={x + S / 2} y1={y + d} y2={y + d} />
            ))}
          </g>
        );
      })()}
      <circle className="hr-start" {...(({ x, y }) => ({ cx: x, cy: y }))(px(p.start))} r="18" />
      {/* Patrol patterns */}
      {p.patrols.map((pat, i) => {
        const pts = pat.route.map(px);
        const d = pts.map((q, k) => `${k ? 'L' : 'M'}${q.x} ${q.y}`).join(' ') + (pat.kind === 'loop' ? ' Z' : '');
        return <path key={i} className="hr-patrol-route" d={d} style={{ stroke: PATROL_COLORS[i] } as CSSProperties} />;
      })}
      {/* The plan */}
      {route.length > 1 && <polyline className="hr-plan" points={route.map((c) => `${px(c).x},${px(c).y}`).join(' ')} />}
      {route.map((c, i) => {
        if (i === 0) return null;
        const { x, y } = px(c);
        const w = waits.get(i);
        const last = i === route.length - 1 || route[i + 1] !== c;
        return last ? (
          <g key={i} className={`hr-step${i <= boatT && mode !== 'edit' ? ' is-done' : ''}`}>
            <circle cx={x - 15} cy={y - 15} r="9" />
            <text x={x - 15} y={y - 11.5}>
              {i}
            </text>
            {w ? <text className="hr-wait" x={x + 10} y={y + 22}>{`wait ×${w}`}</text> : null}
          </g>
        ) : null;
      })}
      {/* Next-step choices */}
      {options.map((c) => {
        const { x, y } = px(c);
        return (
          <rect
            key={c}
            className={`hr-option${c === end ? ' is-wait' : ''}`}
            x={x - S / 2 + 3}
            y={y - S / 2 + 3}
            width={S - 6}
            height={S - 6}
            rx="8"
            role="button"
            aria-label={c === end ? 'Wait a turn' : `Sail to row ${rc(p.size, c).r + 1}, column ${rc(p.size, c).c + 1}`}
            onPointerDown={(e) => {
              e.preventDefault();
              onCell(c);
            }}
          />
        );
      })}
      {/* Patrol boats at the shown turn, with an arrow to where they go next */}
      {p.patrols.map((pat, i) => {
        const a = px(patrolAt(pat, viewT));
        const b = px(patrolAt(pat, viewT + 1));
        const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
        return (
          <g key={i} className={`hr-patrol${caughtBy === i ? ' is-catcher' : ''}`} style={{ '--pc': PATROL_COLORS[i] } as CSSProperties}>
            {(a.x !== b.x || a.y !== b.y) && <line className="hr-patrol-next" x1={a.x} y1={a.y} x2={(a.x + b.x) / 2} y2={(a.y + b.y) / 2} />}
            <g transform={`translate(${a.x} ${a.y}) rotate(${ang})`}>
              <path d="M-14 -8 L8 -8 L16 0 L8 8 L-14 8 Z" />
              <circle cx="-3" cy="0" r="3" className="hr-light" />
            </g>
          </g>
        );
      })}
      {/* The boat */}
      <g className="hr-boat" style={{ transform: `translate(${boat.x}px, ${boat.y}px)` } as CSSProperties}>
        <g className="hr-boat-body">
          <path d="M-14 2 L14 2 L9 11 L-9 11 Z" />
          <path d="M-1 -16 L-1 1 L-12 1 Z" className="hr-sail" />
          <path d="M1 -13 L1 1 L10 1 Z" className="hr-sail" />
        </g>
      </g>
    </svg>
  );
}
