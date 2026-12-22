import type { CSSProperties } from 'react';
import { HOLD_MS, RADIUS, SIZE, type CollisionState } from './engine';

interface Props {
  state: CollisionState;
  started: boolean;
  won: boolean;
  /** 0 → 1 through the round. */
  progress: number;
  secondsLeft: number;
  onHold: (id: number) => void;
}

/** Hit area around each walker, bigger than the walker so taps on a phone land. */
const TAP_R = 7.5;

export function Board({ state, started, won, progress, secondsLeft, onHold }: Props) {
  return (
    <div className={`cc-board${won ? ' is-won' : ''}`}>
      <div className="cc-top">
        <span className="cc-chip cc-good">✓ {state.exits} out</span>
        <span className="cc-chip">{secondsLeft}s</span>
        <span className="cc-chip cc-bad">✗ {state.collisions} bumps</span>
      </div>
      <div className="cc-timebar" aria-hidden>
        <span style={{ '--p': 1 - progress } as CSSProperties} />
      </div>
      <div className="cc-arena">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`${state.walkers.length} walkers on the board`}>
          <defs>
            <pattern id="cc-grid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M10 0H0V10" fill="none" className="cc-gridline" strokeWidth="0.3" />
            </pattern>
          </defs>
          <rect width={SIZE} height={SIZE} fill="url(#cc-grid)" />
          {state.walkers.map((w) => (
            <g key={`p${w.id}`} className="cc-path">
              <line x1={w.x} y1={w.y} x2={w.to.x} y2={w.to.y} stroke={w.color} strokeWidth="0.8" strokeDasharray="1.6 1.6" />
              <circle cx={w.to.x} cy={w.to.y} r="2.4" fill="none" stroke={w.color} strokeWidth="0.8" />
            </g>
          ))}
          {state.flashes.map((f) => (
            <circle key={`${f.kind}${f.atMs}${f.x}`} className={`cc-flash is-${f.kind}`} cx={f.x} cy={f.y} r={f.kind === 'bump' ? 6 : 4} />
          ))}
          {state.walkers.map((w) => {
            const held = w.heldMs > 0;
            const angle = (Math.atan2(w.dy, w.dx) * 180) / Math.PI;
            return (
              <g
                key={w.id}
                className={`cc-walker${held ? ' is-held' : ''}`}
                transform={`translate(${w.x} ${w.y})`}
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  e.preventDefault();
                  onHold(w.id);
                }}
              >
                <circle r={TAP_R} fill="transparent" />
                {held && (
                  <circle
                    r={RADIUS + 1.6}
                    fill="none"
                    stroke={w.color}
                    strokeWidth="0.9"
                    pathLength={100}
                    strokeDasharray={`${(w.heldMs / HOLD_MS) * 100} 100`}
                    transform="rotate(-90)"
                  />
                )}
                <g transform={`rotate(${angle})`}>
                  <circle r={RADIUS} fill={w.color} stroke="#fff" strokeWidth="0.7" />
                  {held ? (
                    <>
                      <rect x="-1.5" y="-1.6" width="1" height="3.2" fill="#fff" transform={`rotate(${-angle})`} />
                      <rect x="0.5" y="-1.6" width="1" height="3.2" fill="#fff" transform={`rotate(${-angle})`} />
                    </>
                  ) : (
                    <path d="M0.6 -1.6 L2.6 0 L0.6 1.6 Z" fill="#fff" />
                  )}
                </g>
              </g>
            );
          })}
        </svg>
        {!started && (
          <p className="cc-overlay">
            Walkers cross the board. <strong>Tap one</strong> to stop it for 1.5 s, so no two bump.
          </p>
        )}
      </div>
      <p className="cc-hint muted small">Tap a walker to stop it for a moment. Tap again to keep it stopped.</p>
    </div>
  );
}
