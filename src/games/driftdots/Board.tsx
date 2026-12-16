import { useEffect, type CSSProperties, type ReactNode, type RefObject, type PointerEvent as ReactPointerEvent } from 'react';
import type { Phase } from './DriftDotsGame';
import {
  APERTURE,
  DIR_ANGLE,
  DIR_GLYPH,
  dirsFor,
  MAX_COHERENCE,
  MIN_COHERENCE,
  pct,
  summarize,
  threshold,
  type Cloud,
  type Dir,
  type DriftDotsState,
  type TrialRecord,
} from './engine';

export interface Feedback {
  record: TrialRecord;
  key: number;
}

interface Props {
  state: DriftDotsState;
  directions: number;
  phase: Phase;
  feedback: Feedback | null;
  /** Bumps when you answer before the dots. */
  nudge: number;
  /** Reduced motion: the dots move at half speed. */
  slow: boolean;
  started: boolean;
  paused: boolean;
  won: boolean;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  onAnswer: (dir: Dir, e: { timeStamp: number }) => void;
}

/** Dot radius in cloud units (the cloud is APERTURE units in radius). */
const DOT_R = 1.7;
const colorCache = new WeakMap<HTMLCanvasElement, string>();

/** Draws the cloud (or clears the canvas when `cloud` is null). Works in device pixels. */
export function drawCloud(canvas: HTMLCanvasElement | null, cloud: Cloud | null) {
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!cloud) {
    colorCache.delete(canvas); // pick up a theme change on the next trial
    return;
  }
  let color = colorCache.get(canvas);
  if (!color) {
    color = getComputedStyle(canvas).color || '#fff';
    colorCache.set(canvas, color);
  }
  const scale = canvas.width / (2 * APERTURE);
  const c = canvas.width / 2;
  const r = Math.max(1, DOT_R * scale);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const d of cloud.dots) {
    const x = c + d.x * scale;
    const y = c + d.y * scale;
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
  ctx.fill();
}

/** Coherence per trial on a log scale, with the threshold as a dashed line. */
function CoherenceChart({ state, won }: { state: DriftDotsState; won: boolean }) {
  const n = state.trials.length;
  const w = 100 / n;
  const y = (c: number) => 38 - (Math.log(c / MIN_COHERENCE) / Math.log(MAX_COHERENCE / MIN_COHERENCE)) * 36;
  const th = threshold(state);
  const label = `Share of dots moving together per trial (log scale); now ${pct(state.coherence)}`;
  const pts = state.records.map((r, i) => `${i * w + w / 2},${y(r.coherence)}`);
  return (
    <figure className="dd-chart" aria-label={label}>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={label}>
        {state.reversals.length > 0 && <line className="dd-chart-threshold" x1="0" x2="100" y1={y(th)} y2={y(th)} />}
        {pts.length > 1 && <polyline className="dd-chart-line" points={pts.join(' ')} />}
        {state.records.map((r, i) => (
          <rect key={i} className={`dd-chart-dot is-${r.result}`} x={i * w + w / 2 - 0.8} y={y(r.coherence) - 1.6} width={1.6} height={3.2} style={{ '--i': i } as CSSProperties}>
            <title>{`#${i + 1}: ${pct(r.coherence)} together, ${r.result === 'correct' ? 'right' : r.result === 'wrong' ? 'wrong' : 'no answer'}`}</title>
          </rect>
        ))}
      </svg>
      <figcaption className="muted small">
        {state.records.length ? (
          <>
            together now <strong>{pct(state.coherence)}</strong>
            {state.reversals.length > 0 && (
              <>
                {' '}
                · threshold <strong>{pct(th)}</strong>
              </>
            )}
          </>
        ) : won ? (
          'No answers'
        ) : (
          'The share of dots moving together shows up here: lower is better'
        )}
      </figcaption>
    </figure>
  );
}

export function Board({ state, directions, phase, feedback, nudge, slow, started, paused, won, canvasRef, onAnswer }: Props) {
  const active = started && !paused && !won;
  const s = won ? summarize(state) : null;
  const shown = phase === 'feedback' || phase === 'done' ? feedback?.record : undefined;
  const dirs = dirsFor(directions);

  // Keep the canvas's backing store at device-pixel size.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const fit = () => {
      const px = Math.round(canvas.clientWidth * (window.devicePixelRatio || 1));
      if (px > 0 && canvas.width !== px) {
        canvas.width = px;
        canvas.height = px;
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [canvasRef]);

  let message: ReactNode = null;
  if (paused) message = <span className="muted">Paused: this trial starts over</span>;
  else if (shown) {
    message =
      shown.result === 'correct' ? (
        <span key={feedback!.key} className="dd-feedback is-correct">
          Right · {pct(shown.coherence)} together
        </span>
      ) : (
        <span key={feedback!.key} className={`dd-feedback is-${shown.result}`}>
          {shown.result === 'wrong' ? 'Wrong' : 'Too slow'}: they drifted {DIR_GLYPH[shown.dir]}
        </span>
      );
  } else if (nudge && phase === 'fix') {
    message = (
      <span key={nudge} className="dd-nudge">
        Wait for the dots
      </span>
    );
  } else if (phase === 'respond') message = <span className="muted">Which way did they drift?</span>;

  const down = (dir: Dir) => (e: ReactPointerEvent) => {
    e.preventDefault();
    if (active) onAnswer(dir, e);
  };

  return (
    <div className={`dd-board${won ? ' is-won' : ''}`}>
      <div className="dd-progress" aria-hidden>
        <span style={{ '--p': state.records.length / state.trials.length } as CSSProperties} />
      </div>
      <div className="dd-stage">
        <div className="dd-ring" role="group" aria-label="Which way the dots drifted">
          <canvas ref={canvasRef} className="dd-cloud" aria-label="A cloud of moving dots" role="img" />
          {active && phase === 'fix' && <span className="dd-fix" aria-hidden />}
          {dirs.map((d) => {
            const a = (DIR_ANGLE[d] * Math.PI) / 180;
            const mark = shown ? (d === shown.dir ? ' is-answer' : d === shown.answer ? ' is-wrong' : '') : '';
            return (
              <button
                key={d}
                type="button"
                className={`btn dd-btn${mark}`}
                style={{ left: `${50 + Math.cos(a) * 44}%`, top: `${50 + Math.sin(a) * 44}%` }}
                disabled={!active}
                aria-label={`Drifted ${d.replace('-', ' ')}`}
                onPointerDown={down(d)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (active) onAnswer(d, e);
                  }
                }}
              >
                {DIR_GLYPH[d]}
              </button>
            );
          })}
          {/* Up top: the shell's Start button covers the middle of the board before play. */}
          {!started && (
            <div className="dd-overlay dd-intro">
              <span>Keep your eyes on the middle. Some dots drift together: say which way.</span>
              {slow && (
                <span className="dd-warning small" role="note">
                  Reduced motion is on: the dots move at half speed. Skip this game if moving dots bother you.
                </span>
              )}
            </div>
          )}
          {won && s && (
            <div className="dd-overlay dd-done">
              <strong>Done!</strong>
              <span className="muted small">
                threshold {pct(s.threshold)} together · {s.accuracy}% right
                {s.correct ? ` · median ${s.medianRtMs} ms` : ''}
              </span>
            </div>
          )}
        </div>
        <div className="dd-status" aria-live="polite">
          {won ? null : message}
        </div>
      </div>
      <CoherenceChart state={state} won={won} />
      <p className="dd-hint muted small">
        {directions === 8
          ? 'Arrow keys (two together for a diagonal), the number pad, or tap the ring.'
          : 'Arrow keys or tap the ring.'}{' '}
        After two right answers in a row fewer dots move together; after a miss, more do.
      </p>
    </div>
  );
}
