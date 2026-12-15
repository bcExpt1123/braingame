import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { radiusAt, summarize, type TapOutcome, type TargetTapState } from './engine';
import { ARENA_H, ARENA_W } from './settings';

/** A short effect where a tap landed. */
export interface Pop {
  x: number;
  y: number;
  kind: TapOutcome['kind'];
  key: number;
}

interface Props {
  state: TargetTapState;
  /** Game-clock time of this frame. */
  t: number;
  started: boolean;
  paused: boolean;
  won: boolean;
  /** Share of the round gone, 0–1. */
  progress: number;
  durationSec: number;
  pops: Pop[];
  onTap: (x: number, y: number, pointerType: string) => void;
}

export function Board({ state, t, started, paused, won, progress, durationSec, pops, onTap }: Props) {
  const active = started && !paused && !won;
  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    // Pointer-down, not click: a speed game can't wait for the finger to lift.
    e.preventDefault();
    if (!active) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = ((e.clientX - rect.left) / rect.width) * ARENA_W;
    const y = ((e.clientY - rect.top) / rect.height) * ARENA_H;
    onTap(x, y, e.pointerType);
  };
  const s = won ? summarize(state) : null;
  return (
    <div className={`tt-board${won ? ' is-won' : ''}`}>
      <div className="tt-progress" aria-hidden>
        <span style={{ '--p': progress } as CSSProperties} />
      </div>
      <div className="tt-arena-wrap">
        <svg
          className="tt-arena"
          viewBox={`0 0 ${ARENA_W} ${ARENA_H}`}
          role="application"
          aria-label="Target arena: tap the targets before they shrink away"
          onPointerDown={onPointerDown}
        >
          {!paused &&
            state.targets.map((o) => {
              const r = radiusAt(o, t);
              // Position on the outer group; the pop-in animation (a CSS transform) on the inner one, so it can't override it.
              return (
                <g key={o.id} className="tt-spot" data-x={o.x} data-y={o.y} data-r={r} transform={`translate(${o.x} ${o.y})`}>
                  {o.decoy ? (
                    <g className="tt-target is-decoy">
                      <circle r={r} />
                      <path d={`M${-r * 0.45},${-r * 0.45}L${r * 0.45},${r * 0.45}M${r * 0.45},${-r * 0.45}L${-r * 0.45},${r * 0.45}`} />
                    </g>
                  ) : (
                    <g className="tt-target">
                      <circle className="tt-ring" r={r} />
                      <circle className="tt-mid" r={r * 0.62} />
                      <circle className="tt-dot" r={r * 0.26} />
                    </g>
                  )}
                </g>
              );
            })}
          {!paused &&
            pops.map((p) => (
              <g key={p.key} className={`tt-pop is-${p.kind}`} transform={`translate(${p.x} ${p.y})`}>
                {p.kind === 'empty' ? <circle r={3} /> : <circle r={10} />}
              </g>
            ))}
          {won && state.hits.map((h, i) => <circle key={i} className="tt-mark" cx={h.x} cy={h.y} r={3} style={{ '--i': i } as CSSProperties} />)}
        </svg>
        {!started && <div className="tt-overlay">Targets pop up here. Tap each one before it shrinks away.</div>}
        {paused && <div className="tt-overlay">Paused</div>}
        {won && s && (
          <div className="tt-overlay tt-done">
            <strong>Time!</strong>
            <span className="muted small">
              {s.hits} hits in {durationSec} s · {s.accuracy}% accuracy · level {s.peakLevel}
            </span>
          </div>
        )}
      </div>
      <p className="tt-hint muted small">Tap or click the targets. Avoid the red ✕ decoys, and don't tap empty space.</p>
    </div>
  );
}
