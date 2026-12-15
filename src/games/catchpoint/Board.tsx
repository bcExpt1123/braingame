import type { CSSProperties, ReactNode, PointerEvent as ReactPointerEvent } from 'react';
import type { Phase } from './CatchPointGame';
import { BALL_R, CUTOFF_MS, errorText, PERFECT_MS, summarize, tendencyText, type CatchPointState, type Trial, type TrialRecord } from './engine';
import { TRACK_H, TRACK_W } from './settings';

/** Where the ball really was when you pressed, shown after each trial. */
export interface Reveal {
  /** Ball center at the press; null for a miss. */
  x: number | null;
  lineX: number;
  record: TrialRecord;
  key: number;
}

interface Props {
  state: CatchPointState;
  trial: Trial | undefined;
  phase: Phase;
  ballX: number | null;
  reveal: Reveal | null;
  /** Bumps when you press before the ball rolls. */
  nudge: number;
  started: boolean;
  paused: boolean;
  won: boolean;
  onPress: (e: { timeStamp: number }) => void;
}

const GROUND_Y = 104;
const BALL_Y = GROUND_Y - BALL_R;
const COVER_TOP = 46;

function ErrorChart({ state, won }: { state: CatchPointState; won: boolean }) {
  const n = state.trials.length;
  const w = 100 / n;
  const s = summarize(state);
  const pressed = s.hits + s.off > 0;
  const tendency = tendencyText(s);
  const label = pressed ? `Timing error per trial: average ${s.avgErrorMs} ms, ${tendency}` : 'Timing error per trial';
  return (
    <figure className="cp-chart" aria-label={label}>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={label}>
        <line className="cp-chart-zero" x1="0" x2="100" y1="20" y2="20" />
        {state.records.map((r, i) => {
          const style = { '--i': i } as CSSProperties;
          if (r.errorMs == null) return <rect key={i} className="is-miss" x={i * w + w * 0.3} y={18.5} width={w * 0.4} height={3} style={style} />;
          // Late above the line, early below; full height at the cut-off.
          const h = Math.max(0.8, (Math.min(Math.abs(r.errorMs), CUTOFF_MS) / CUTOFF_MS) * 19);
          return (
            <rect key={i} className={`is-${r.kind}`} x={i * w + w * 0.15} y={r.errorMs > 0 ? 20 - h : 20} width={w * 0.7} height={h} style={style}>
              <title>{`#${i + 1}: ${errorText(r.errorMs)}`}</title>
            </rect>
          );
        })}
      </svg>
      <figcaption className="muted small">
        {pressed ? (
          <>
            average error <strong>{s.avgErrorMs} ms</strong> · median {s.medianErrorMs} ms · {tendency}
          </>
        ) : won ? (
          'No presses'
        ) : (
          <>late ↑ · early ↓ · your timing shows up here</>
        )}
      </figcaption>
    </figure>
  );
}

export function Board({ state, trial, phase, ballX, reveal, nudge, started, paused, won, onPress }: Props) {
  const active = started && !paused && !won;
  const down = (e: ReactPointerEvent) => {
    // Pointer-down: a timing game can't wait for the finger to lift.
    e.preventDefault();
    if (active) onPress(e);
  };
  const s = won ? summarize(state) : null;
  const showTrial = started && !paused && trial;
  const shown = phase === 'feedback' || phase === 'done' ? reveal : null;

  let message: ReactNode = null;
  if (!started) message = <span className="muted">Press Start</span>;
  else if (paused) message = <span className="muted">Paused: this trial will be replaced with a new one</span>;
  else if (shown) {
    const r = shown.record;
    message =
      r.errorMs == null ? (
        <span className="cp-feedback is-miss">No press</span>
      ) : (
        <span key={shown.key} className={`cp-feedback is-${r.kind}${Math.abs(r.errorMs) <= PERFECT_MS ? ' is-perfect' : ''}`}>
          {Math.abs(r.errorMs) <= PERFECT_MS ? 'Perfect! ' : ''}
          {errorText(r.errorMs)}
          {r.kind === 'hit' ? ` · +${r.points}` : ' · too far off'}
        </span>
      );
  } else if (phase === 'ready') message = <span key={nudge} className={`muted${nudge ? ' cp-nudge' : ''}`}>{nudge ? 'Wait for it to roll…' : 'Get ready…'}</span>;

  return (
    <div className={`cp-board${won ? ' is-won' : ''}`}>
      <div className="cp-progress" aria-hidden>
        <span style={{ '--p': state.records.length / state.trials.length } as CSSProperties} />
      </div>
      <div className="cp-stage">
        <svg
          className="cp-track"
          viewBox={`0 0 ${TRACK_W} ${TRACK_H}`}
          role="application"
          aria-label="Track: press Space, J or tap when the hidden ball crosses the line"
          onPointerDown={down}
        >
          <line className="cp-ground" x1="0" x2={TRACK_W} y1={GROUND_Y} y2={GROUND_Y} />
          {showTrial && (
            <>
              {ballX != null && phase !== 'feedback' && phase !== 'done' && <circle className="cp-ball" cx={ballX} cy={BALL_Y} r={BALL_R} />}
              <rect className="cp-cover" x={trial.coverX} y={COVER_TOP} width={TRACK_W - trial.coverX + 2} height={GROUND_Y - COVER_TOP + 8} rx="6" />
              <g className="cp-line">
                <line x1={trial.lineX} x2={trial.lineX} y1={COVER_TOP - 22} y2={GROUND_Y + 10} />
                <path d={`M${trial.lineX},${COVER_TOP - 22} l12,5 l-12,5 z`} />
              </g>
              {shown && shown.x != null && (
                <g key={shown.key} className={`cp-reveal is-${shown.record.kind}`}>
                  <circle cx={Math.min(TRACK_W - 2, shown.x)} cy={BALL_Y} r={BALL_R} />
                  <line x1={Math.min(TRACK_W - 2, shown.x)} x2={Math.min(TRACK_W - 2, shown.x)} y1={GROUND_Y + 3} y2={GROUND_Y + 16} />
                </g>
              )}
            </>
          )}
        </svg>
        {won && s ? (
          <div className="cp-done">
            <strong>Done!</strong>
            <span className="muted small">
              {s.hits + s.off > 0 ? `average error ${s.avgErrorMs} ms · ${tendencyText(s)}` : 'no presses'} · {s.perfect} perfect
            </span>
          </div>
        ) : (
          <div className="cp-status" aria-live="polite">
            {message}
          </div>
        )}
      </div>
      <ErrorChart state={state} won={won} />
      <p className="cp-hint muted small">Press Space or J, or tap the track, the moment you think the ball crosses the line. Behind the cover it keeps its speed.</p>
    </div>
  );
}
