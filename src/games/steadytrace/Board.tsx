import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { REDUCED_MOTION_MAX_SPEED, summarize, type SteadyTraceState } from './engine';
import { ARENA_H, ARENA_W } from './settings';

interface Props {
  state: SteadyTraceState;
  /** The pointer or the arrow-key dot, arena units; null when off the board. */
  cursor: { x: number; y: number } | null;
  keys: boolean;
  inside: boolean;
  /** The ring is waiting in the middle before it moves. */
  lead: boolean;
  leadLeftSec: number;
  started: boolean;
  paused: boolean;
  won: boolean;
  /** Share of the round gone, 0–1. */
  progress: number;
  /** Reduced motion: the ring's speed is capped. */
  capped: boolean;
  onPointer: (p: { x: number; y: number } | null) => void;
}

export function Board({ state, cursor, keys, inside, lead, leadLeftSec, started, paused, won, progress, capped, onPointer }: Props) {
  const toArena = (e: ReactPointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return { x: ((e.clientX - rect.left) / rect.width) * ARENA_W, y: ((e.clientY - rect.top) / rect.height) * ARENA_H };
  };
  const track = (e: ReactPointerEvent<SVGSVGElement>) => {
    // A mouse hovering counts; a finger or pen counts while it touches the screen.
    if (e.pointerType !== 'mouse' && e.buttons === 0 && e.type !== 'pointerdown') return onPointer(null);
    onPointer(toArena(e));
  };
  const lift = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.type === 'pointerleave' || e.pointerType !== 'mouse') onPointer(null);
  };

  const m = state.motion;
  const s = won ? summarize(state) : null;
  const showRing = started && !paused && !won;
  return (
    <div className={`st-board${won ? ' is-won' : ''}`}>
      <div className="st-progress" aria-hidden>
        <span style={{ '--p': progress } as CSSProperties} />
      </div>
      <div className="st-arena-wrap">
        <svg
          className={`st-arena${keys ? ' is-keys' : ''}`}
          viewBox={`0 0 ${ARENA_W} ${ARENA_H}`}
          role="application"
          aria-label={keys ? 'Arena: steer the dot with the arrow keys and keep it inside the ring' : 'Arena: keep your pointer inside the moving ring'}
          onPointerDown={(e) => {
            e.preventDefault();
            track(e);
          }}
          onPointerMove={track}
          onPointerUp={lift}
          onPointerCancel={lift}
          onPointerLeave={lift}
        >
          {showRing && (
            <g className={`st-ring${inside ? ' is-in' : ''}${lead ? ' is-lead' : ''}`} transform={`translate(${m.x} ${m.y})`}>
              <circle className="st-ring-fill" r={state.radius} />
              <circle className="st-ring-edge" r={state.radius} />
              <circle className="st-ring-core" r={3} />
            </g>
          )}
          {showRing && keys && cursor && <circle className="st-dot" cx={cursor.x} cy={cursor.y} r={5} />}
          {won &&
            state.trail.map((p, i) => (
              <circle key={i} className={`st-mark${p.inside ? ' is-in' : ''}`} cx={p.x} cy={p.y} r={2.4} style={{ '--i': i } as CSSProperties} />
            ))}
        </svg>
        {!started && (
          <div className="st-overlay">
            <span>{keys ? 'Steer the dot with the arrow keys and keep it inside the ring.' : 'Keep your pointer or finger inside the ring as it wanders.'}</span>
            {capped && (
              <span className="st-warning small" role="note">
                Reduced motion is on: the ring will never go faster than {REDUCED_MOTION_MAX_SPEED} units/s. The game still needs you to follow movement; skip it if
                motion bothers you.
              </span>
            )}
          </div>
        )}
        {lead && !paused && <div className="st-overlay st-lead">{keys ? 'Get ready…' : `Put your pointer in the ring · ${leadLeftSec}`}</div>}
        {paused && <div className="st-overlay">Paused</div>}
        {won && s && (
          <div className="st-overlay st-done">
            <strong>Time!</strong>
            <span className="muted small">
              {s.onTargetPct}% on target · longest streak {s.longestStreakSec} s · {s.avgDistancePct}% of the radius from center on average
            </span>
          </div>
        )}
      </div>
      <p className="st-hint muted small">
        {keys ? 'Hold the arrow keys to steer; two at once go diagonally.' : 'Mouse: just move. Touch or pen: keep your finger on the screen.'} The ring
        glows green while you are inside.
      </p>
    </div>
  );
}
