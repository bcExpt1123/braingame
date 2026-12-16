import { useEffect, type CSSProperties, type ReactNode, type RefObject, type PointerEvent as ReactPointerEvent } from 'react';
import type { Phase } from './LineUpGame';
import { MAX_OFFSET, MIN_OFFSET, px, summarize, threshold, type LineUpState, type Side, type Trial, type TrialRecord } from './engine';

export interface Feedback {
  record: TrialRecord;
  key: number;
}

interface Props {
  state: LineUpState;
  displayMs: number;
  phase: Phase;
  feedback: Feedback | null;
  /** Bumps when you answer before the lines. */
  nudge: number;
  started: boolean;
  paused: boolean;
  won: boolean;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  /** Called after the canvas is resized (which clears it). */
  onResize: () => void;
  onAnswer: (side: Side, e: { timeStamp: number }) => void;
}

/** Line width and length, CSS px. */
const LINE_W = 2;
const LINE_LEN = 46;
const ARROW: Record<Side, string> = { left: '←', right: '→' };

/**
 * Draws the two lines (or clears the canvas when `show` is null). Works in device pixels: the lower line is
 * `offset` device pixels off, and a fractional position is drawn with antialiasing (partly lit pixel columns).
 */
export function drawLines(canvas: HTMLCanvasElement | null, show: { trial: Trial; offset: number } | null) {
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!show || !canvas.clientWidth) return;
  const dpr = canvas.width / canvas.clientWidth;
  const w = Math.max(1, Math.round(LINE_W * dpr));
  const len = Math.round(LINE_LEN * dpr);
  const gap = Math.round(show.trial.gap * dpr);
  const top = Math.round((canvas.height - 2 * len - gap) / 2);
  const x = canvas.width / 2 + show.trial.jitter * dpr - w / 2;
  const shift = show.trial.side === 'right' ? show.offset : -show.offset;
  ctx.fillStyle = getComputedStyle(canvas).color || '#000';
  ctx.fillRect(x, top, w, len);
  ctx.fillRect(x + shift, top + len + gap, w, len);
}

/** The shift per trial on a log scale, with the threshold as a dashed line. */
function ShiftChart({ state, won }: { state: LineUpState; won: boolean }) {
  const n = state.trials.length;
  const w = 100 / n;
  const y = (v: number) => 38 - (Math.log(v / MIN_OFFSET) / Math.log(MAX_OFFSET / MIN_OFFSET)) * 36;
  const th = threshold(state);
  const label = `Shift per trial in screen pixels (log scale); now ${px(state.offset)}`;
  const pts = state.records.map((r, i) => `${i * w + w / 2},${y(r.offset)}`);
  return (
    <figure className="lu-chart" aria-label={label}>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={label}>
        {state.reversals.length > 0 && <line className="lu-chart-threshold" x1="0" x2="100" y1={y(th)} y2={y(th)} />}
        {pts.length > 1 && <polyline className="lu-chart-line" points={pts.join(' ')} />}
        {state.records.map((r, i) => (
          <rect key={i} className={`lu-chart-dot is-${r.result}`} x={i * w + w / 2 - 0.6} y={y(r.offset) - 1.6} width={1.2} height={3.2} style={{ '--i': i } as CSSProperties}>
            <title>{`#${i + 1}: ${px(r.offset)}, ${r.result === 'correct' ? 'right' : r.result === 'wrong' ? 'wrong' : 'no answer'}`}</title>
          </rect>
        ))}
      </svg>
      <figcaption className="muted small">
        {state.records.length ? (
          <>
            shift now <strong>{px(state.offset)}</strong>
            {state.reversals.length > 0 && (
              <>
                {' '}
                · threshold <strong>{px(th)}</strong>
              </>
            )}
          </>
        ) : won ? (
          'No answers'
        ) : (
          'The shift in screen pixels shows up here: lower is better'
        )}
      </figcaption>
    </figure>
  );
}

export function Board({ state, displayMs, phase, feedback, nudge, started, paused, won, canvasRef, onResize, onAnswer }: Props) {
  const active = started && !paused && !won;
  const s = won ? summarize(state) : null;
  const shown = phase === 'feedback' || phase === 'done' ? feedback?.record : undefined;

  // Keep the canvas's backing store at device-pixel size.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      if (w > 0 && h > 0 && (canvas.width !== w || canvas.height !== h)) {
        canvas.width = w;
        canvas.height = h;
        onResize();
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [canvasRef, onResize]);

  let message: ReactNode = null;
  if (paused) message = <span className="muted">Paused: this trial starts over</span>;
  else if (won) message = null;
  else if (shown) {
    message =
      shown.result === 'correct' ? (
        <span key={feedback!.key} className="lu-feedback is-correct">
          Right · {px(shown.offset)}
        </span>
      ) : (
        <span key={feedback!.key} className={`lu-feedback is-${shown.result}`}>
          {shown.result === 'wrong' ? 'Wrong' : 'Too slow'}: it was shifted {ARROW[shown.side]}
        </span>
      );
  } else if (nudge && phase === 'ready') {
    message = (
      <span key={nudge} className="lu-nudge">
        Wait for the lines
      </span>
    );
  } else if (phase === 'respond') message = <span className="muted">Which way was the lower line shifted?</span>;

  const down = (side: Side) => (e: ReactPointerEvent) => {
    e.preventDefault();
    if (active) onAnswer(side, e);
  };

  return (
    <div className={`lu-board${won ? ' is-won' : ''}`}>
      <div className="lu-progress" aria-hidden>
        <span style={{ '--p': state.records.length / state.trials.length } as CSSProperties} />
      </div>
      <div className="lu-stage">
        {/* Up top: the shell's Start button covers the middle of the board before play. */}
        {!started && <p className="lu-tip">Is the lower line shifted left or right of the upper one? Sit still and look closely.</p>}
        <canvas ref={canvasRef} className="lu-canvas" role="img" aria-label="Two short vertical lines, one above the other" />
        {won && s ? (
          <div className="lu-done">
            <strong>Done!</strong>
            <span className="muted small">
              threshold {px(s.threshold)} · {s.accuracy}% right{s.correct ? ` · smallest right ${px(s.bestOffset)}` : ''}
            </span>
          </div>
        ) : (
          <div className="lu-status" aria-live="polite">
            {message}
          </div>
        )}
      </div>
      <div className="lu-pad" role="group" aria-label="Which way the lower line is shifted">
        {(['left', 'right'] as Side[]).map((side) => {
          const mark = shown ? (side === shown.side ? ' is-answer' : side === shown.answer ? ' is-wrong' : '') : '';
          return (
            <button
              key={side}
              type="button"
              className={`btn lu-btn${mark}`}
              disabled={!active}
              aria-label={`Shifted ${side}`}
              onPointerDown={down(side)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (active) onAnswer(side, e);
                }
              }}
            >
              {side === 'left' ? '← Left' : 'Right →'}
            </button>
          );
        })}
      </div>
      <ShiftChart state={state} won={won} />
      <p className="lu-hint muted small">
        Left / right arrow keys or the buttons. {displayMs ? `The lines show for ${displayMs} ms.` : 'The lines stay up until you answer.'} Shifts are in screen
        pixels and go below one pixel; results depend on the screen, so compare only with your own past runs.
      </p>
    </div>
  );
}
