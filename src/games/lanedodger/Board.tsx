import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { isStumbling, OBSTACLE_HALF_H, RUNNER_Y, summarize, VIEW_H, VIEW_W, type RunState } from './engine';

interface Props {
  state: RunState;
  started: boolean;
  paused: boolean;
  won: boolean;
  progress: number;
  /** Reduced motion: slower, and the lane marks stand still. */
  capped: boolean;
  onSwitch: (dir: -1 | 1) => void;
}

/** Lane dashes repeat every DASH units of distance. */
const DASH = 44;
const KINDS = ['crate', 'cone', 'log'] as const;

/** Obstacles are drawn from plain shapes. The look is only for variety: all of them block a lane the same way. */
function Obstacle({ kind, w }: { kind: (typeof KINDS)[number]; w: number }) {
  const h = OBSTACLE_HALF_H;
  if (kind === 'crate') {
    return (
      <g className="ld-crate">
        <rect x={-w} y={-h} width={w * 2} height={h * 2} rx="3" />
        <path d={`M${-w + 4},${-h + 4} L${w - 4},${h - 4} M${w - 4},${-h + 4} L${-w + 4},${h - 4}`} />
      </g>
    );
  }
  if (kind === 'cone') {
    return (
      <g className="ld-cone">
        <rect x={-w} y={h - 5} width={w * 2} height="5" rx="2" />
        <path d={`M${-w * 0.6},${h - 5} L${-w * 0.18},${-h} H${w * 0.18} L${w * 0.6},${h - 5} Z`} />
        <path className="ld-stripe" d={`M${-w * 0.42},${h * 0.2} H${w * 0.42}`} />
      </g>
    );
  }
  return (
    <g className="ld-log">
      <rect x={-w} y={-h * 0.75} width={w * 2} height={h * 1.5} rx={h * 0.75} />
      <circle cx={w - h * 0.75} cy="0" r={h * 0.45} />
    </g>
  );
}

export function Board({ state, started, paused, won, progress, capped, onSwitch }: Props) {
  const playing = started && !paused && !won;
  const laneW = VIEW_W / state.lanes;
  const mid = (lane: number) => laneW * (lane + 0.5);
  const obstacleW = Math.min(30, laneW * 0.38);
  const stumbling = started && !won && isStumbling(state);
  const nearRow = won ? undefined : state.rows.find((r) => r.passed && r.nearMs != null && r.hitLane == null);
  const s = won ? summarize(state) : null;
  const dashShift = capped ? 0 : state.s % DASH;

  const tapField = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!playing || e.button !== 0) return;
    e.preventDefault();
    const box = e.currentTarget.getBoundingClientRect();
    const lane = Math.min(state.lanes - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * state.lanes)));
    if (lane !== state.lane) onSwitch(lane < state.lane ? -1 : 1);
  };
  const press = (dir: -1 | 1) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      onSwitch(dir);
    },
    // Enter and Space on a focused button (a pointer press was already handled above).
    onClick: (e: { detail: number }) => {
      if (e.detail === 0) onSwitch(dir);
    },
  });

  return (
    <div className={`ld-board${won ? ' is-won' : ''}`}>
      <div className="ld-progress" aria-hidden>
        <span style={{ '--p': progress } as CSSProperties} />
      </div>
      <div className={`ld-stage${stumbling ? ' is-hit' : ''}`}>
        <svg
          className="ld-field"
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          role="img"
          aria-label={`A track with ${state.lanes} lanes seen from above. The runner is in lane ${state.lane + 1}.`}
          onPointerDown={tapField}
        >
          {Array.from({ length: state.lanes }, (_, i) => (
            <rect key={i} className={`ld-lane${i % 2 ? ' is-odd' : ''}`} x={i * laneW} width={laneW} height={VIEW_H} style={{ '--i': i } as CSSProperties} />
          ))}
          {Array.from({ length: state.lanes - 1 }, (_, i) => (
            <line
              key={i}
              className="ld-dash"
              x1={(i + 1) * laneW}
              x2={(i + 1) * laneW}
              y1={-DASH + dashShift}
              y2={VIEW_H}
              strokeDasharray={`${DASH / 2} ${DASH / 2}`}
            />
          ))}
          {state.rows.map((r) =>
            r.blocked.map(
              (b, lane) =>
                b && (
                  <g key={`${r.id}-${lane}`} transform={`translate(${mid(lane).toFixed(1)} ${(RUNNER_Y - (r.z - state.s)).toFixed(1)})`}>
                    <g className={r.hitLane === lane ? 'ld-broken' : undefined}>
                      <Obstacle kind={KINDS[(r.id + lane) % KINDS.length]} w={obstacleW} />
                    </g>
                  </g>
                ),
            ),
          )}
          <g className={`ld-runner${stumbling ? ' is-stumbling' : ''}`} style={{ transform: `translate(${mid(state.lane)}px, ${RUNNER_Y}px)` }}>
            <ellipse className="ld-shadow" cx="0" cy="12" rx="13" ry="5" />
            <rect className="ld-body" x="-10" y="-6" width="20" height="19" rx="8" />
            <circle className="ld-head" cx="0" cy="-7" r="8" />
            <path className="ld-band" d="M-8,-8 H8" />
          </g>
          {nearRow && (
            <text key={nearRow.id} className="ld-near" x={VIEW_W / 2} y={RUNNER_Y - 44} textAnchor="middle">
              Near miss! +10
            </text>
          )}
          {stumbling && (
            <text className="ld-ouch" x={VIEW_W / 2} y={RUNNER_Y - 44} textAnchor="middle">
              Hit!
            </text>
          )}
        </svg>
        {!started && <p className="ld-tip">Switch lanes to dodge what comes at you.</p>}
        {capped && !won && (
          <p className="ld-warning ld-capped small" role="note">
            Reduced motion: a slow, steady track
          </p>
        )}
        {won && s && (
          <div className="ld-done">
            <strong>{s.meters} m!</strong>
            <span className="small">
              {s.dodged} of {s.rows} rows dodged · {s.nearMisses} near miss{s.nearMisses === 1 ? '' : 'es'} · {s.hits} hit{s.hits === 1 ? '' : 's'}
            </span>
            <span className="small">Longest clean stretch: {s.bestClean} rows</span>
          </div>
        )}
      </div>
      <div className="ld-pad" role="group" aria-label="Switch lane">
        <button type="button" className="btn ld-btn" disabled={!playing} aria-label="Lane left" {...press(-1)}>
          ◀
        </button>
        <button type="button" className="btn ld-btn" disabled={!playing} aria-label="Lane right" {...press(1)}>
          ▶
        </button>
      </div>
      <p className="ld-hint muted small">← → or A / D, the buttons, or tap to the left or right of the runner. Each press moves one lane.</p>
    </div>
  );
}
