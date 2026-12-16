import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { CAR_HALF_W, CAR_Y, laneOffset, roadCenter, ROAD_HALF, signPos, SIGN_R, summarize, VIEW_H, VIEW_W, type DriveState, type Look, type Shape } from './engine';

interface Props {
  state: DriveState;
  /** −1 left, 0 straight, 1 right: tilts the car. */
  steer: number;
  started: boolean;
  paused: boolean;
  won: boolean;
  progress: number;
  /** Reduced motion: slower, and the stripes and edge marks stand still. */
  capped: boolean;
  onTap: (id: number) => void;
  onSteer: (dir: -1 | 1, on: boolean) => void;
}

/** Rows of the road are drawn every ROW units of distance; dashes and edge marks repeat every DASH. */
const ROW = 10;
const DASH = 40;

function shapePath(shape: Shape, r: number): string {
  switch (shape) {
    case 'circle':
      return `M${r},0 A${r},${r} 0 1 1 ${-r},0 A${r},${r} 0 1 1 ${r},0 Z`;
    case 'triangle':
      return `M0,${-r} L${r * 0.95},${r * 0.75} H${-r * 0.95} Z`;
    case 'square':
      return `M${-r * 0.8},${-r * 0.8} H${r * 0.8} V${r * 0.8} H${-r * 0.8} Z`;
    case 'diamond':
      return `M0,${-r * 1.05} L${r * 0.85},0 L0,${r * 1.05} L${-r * 0.85},0 Z`;
  }
}

export function LookGlyph({ look, r, className, style }: { look: Look; r: number; className?: string; style?: CSSProperties }) {
  return <path className={`ds-look is-${look.color}${className ? ` ${className}` : ''}`} d={shapePath(look.shape, r)} style={style} />;
}

function LookIcon({ look }: { look: Look }) {
  return (
    <svg className="ds-icon" viewBox="-12 -12 24 24" aria-hidden>
      <LookGlyph look={look} r={10} />
    </svg>
  );
}

export function Board({ state, steer, started, paused, won, progress, capped, onTap, onSteer }: Props) {
  const playing = started && !paused && !won;
  // The road from just below the view to just above it.
  const rows: { y: number; c: number }[] = [];
  const z0 = state.s - (VIEW_H - CAR_Y) - ROW;
  const zStart = Math.floor(z0 / ROW) * ROW;
  for (let z = zStart; z <= state.s + CAR_Y + ROW; z += ROW) rows.push({ y: CAR_Y - (z - state.s), c: roadCenter(state, z) });
  const road =
    `M${rows.map((p) => `${(p.c - ROAD_HALF).toFixed(1)},${p.y.toFixed(1)}`).join(' L')} ` +
    `L${rows
      .slice()
      .reverse()
      .map((p) => `${(p.c + ROAD_HALF).toFixed(1)},${p.y.toFixed(1)}`)
      .join(' L')} Z`;
  const edge = (side: -1 | 1) => `M${rows.map((p) => `${(p.c + side * ROAD_HALF).toFixed(1)},${p.y.toFixed(1)}`).join(' L')}`;

  // Moving stripes: center dashes and edge marks fixed to the road, so they scroll with it. Left out with reduced motion.
  const marks: { d: string; key: string }[] = [];
  if (!capped) {
    for (let z = Math.floor(z0 / DASH) * DASH; z <= state.s + CAR_Y + DASH; z += DASH) {
      const ya = CAR_Y - (z - state.s);
      const yb = CAR_Y - (z + DASH / 2 - state.s);
      const ca = roadCenter(state, z);
      const cb = roadCenter(state, z + DASH / 2);
      marks.push({ key: `c${z}`, d: `M${ca.toFixed(1)},${ya.toFixed(1)} L${cb.toFixed(1)},${yb.toFixed(1)}` });
    }
  }
  const off = state.playedMs > 0 && Math.abs(laneOffset(state)) > 1;
  const s = won ? summarize(state) : null;

  const hold = (dir: -1 | 1) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      if (playing) onSteer(dir, true);
    },
    onPointerUp: () => onSteer(dir, false),
    onPointerCancel: () => onSteer(dir, false),
    onLostPointerCapture: () => onSteer(dir, false),
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
  });

  return (
    <div className={`ds-board${won ? ' is-won' : ''}${capped ? ' is-still' : ''}`}>
      <div className="ds-progress" aria-hidden>
        <span style={{ '--p': progress } as CSSProperties} />
      </div>
      <div className="ds-target" aria-live="polite">
        Catch every <LookIcon look={state.target} />{' '}
        <strong>
          {state.target.color} {state.target.shape}
        </strong>
      </div>
      <div className={`ds-stage${off && playing ? ' is-off' : ''}`}>
        <svg className="ds-field" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} role="img" aria-label="A winding road seen from above, with the car near the bottom">
          <rect className="ds-grass" width={VIEW_W} height={VIEW_H} />
          <path className="ds-road" d={road} />
          <path className="ds-edge" d={edge(-1)} />
          <path className="ds-edge" d={edge(1)} />
          {marks.map((m) => (
            <path key={m.key} className="ds-dash" d={m.d} />
          ))}
          {state.signs.map((sg) => {
            const p = signPos(state, sg);
            const live = sg.status === 'live';
            return (
              <g key={sg.id} className={`ds-sign is-${sg.status}`} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
                <line className="ds-post" x1="0" y1={SIGN_R} x2="0" y2={SIGN_R + 12} />
                <circle className="ds-plate" r={SIGN_R + 3} />
                <LookGlyph look={sg.look} r={SIGN_R - 3} />
                {sg.status === 'wrong' && <path className="ds-cross" d="M-11,-11 L11,11 M11,-11 L-11,11" />}
                {sg.status === 'caught' && <circle className="ds-ring" r={SIGN_R + 6} />}
                {/* A bigger, invisible hit area so moving signs are easy to tap. */}
                <circle
                  className="ds-hit"
                  r={SIGN_R + 10}
                  role={live && playing ? 'button' : undefined}
                  aria-label={live && playing ? `${sg.look.color} ${sg.look.shape} sign on the ${sg.side}` : undefined}
                  onPointerDown={
                    live && playing
                      ? (e) => {
                          e.preventDefault();
                          onTap(sg.id);
                        }
                      : undefined
                  }
                />
              </g>
            );
          })}
          <g className={`ds-car${off ? ' is-off' : ''}`} transform={`translate(${state.x.toFixed(1)} ${CAR_Y})`}>
            <g className="ds-car-body" style={{ transform: `rotate(${steer * 9}deg)` }}>
              <rect x={-CAR_HALF_W} y="-15" width={CAR_HALF_W * 2} height="30" rx="6" />
              <rect className="ds-car-glass" x={-CAR_HALF_W + 3} y="-9" width={CAR_HALF_W * 2 - 6} height="8" rx="2" />
            </g>
          </g>
        </svg>
        {!started && <p className="ds-tip">Keep the car on the road and tap every matching sign before it goes by.</p>}
        {capped && !won && (
          <p className="ds-warning ds-capped small" role="note">
            Reduced motion: a slower road with still stripes
          </p>
        )}
        {paused && <div className="ds-paused muted">Paused</div>}
        {won && s && (
          <div className="ds-done">
            <strong>Done!</strong>
            <span className="small">
              Caught {s.caught} of {s.targets} · {s.onRoadPct}% on the road
              {s.wrong ? ` · ${s.wrong} wrong tap${s.wrong === 1 ? '' : 's'}` : ''}
            </span>
            {s.caught > 0 && (
              <svg className="ds-trophies" viewBox={`0 0 ${Math.min(s.caught, 20) * 22} 22`} aria-hidden>
                {Array.from({ length: Math.min(s.caught, 20) }, (_, i) => (
                  <g key={i} transform={`translate(${i * 22 + 11} 11)`}>
                    <LookGlyph look={state.target} r={8} className="ds-trophy" style={{ '--i': i } as CSSProperties} />
                  </g>
                ))}
              </svg>
            )}
          </div>
        )}
      </div>
      <div className="ds-pad" role="group" aria-label="Steer">
        <button type="button" className={`btn ds-steer${steer < 0 ? ' is-held' : ''}`} disabled={!playing} aria-label="Steer left" {...hold(-1)}>
          ◀
        </button>
        <button type="button" className={`btn ds-steer${steer > 0 ? ' is-held' : ''}`} disabled={!playing} aria-label="Steer right" {...hold(1)}>
          ▶
        </button>
      </div>
      <p className="ds-hint muted small">
        Steer with ← → or A / D (or hold the buttons). Tap a sign to catch it, or press Space for the nearest one. Wrong taps and leaving the road cost points.
      </p>
    </div>
  );
}
