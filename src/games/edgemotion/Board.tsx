import { useEffect, type CSSProperties, type ReactNode, type RefObject, type PointerEvent as ReactPointerEvent } from 'react';
import type { Phase } from './EdgeMotionGame';
import { currentStage, FIELD, MAX_LEVEL, PATCH_R, patchCenters, pctOf, summarize, type EdgeMotionState, type Patch, type Trial, type TrialRecord } from './engine';

export interface Feedback {
  record: TrialRecord;
  key: number;
}

interface Props {
  state: EdgeMotionState;
  phase: Phase;
  trial: Trial | undefined;
  /** The last trial's patches, to show which way each drifted. */
  shownPatches: Patch[] | null;
  feedback: Feedback | null;
  nudge: number;
  /** Reduced motion: the dots move at half speed. */
  slow: boolean;
  started: boolean;
  paused: boolean;
  won: boolean;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  onAnswer: (index: number, e: { timeStamp: number }) => void;
}

const DOT_R = 1.1;
const DOT_COLOR = '#eef1fa';
const DISC_COLOR = 'rgba(255, 255, 255, 0.07)';

/** Draws the patches (or clears the canvas when `patches` is null). Works in device pixels. */
export function drawPatches(canvas: HTMLCanvasElement | null, patches: Patch[] | null) {
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!patches) return;
  const scale = canvas.width / (2 * FIELD);
  const c = canvas.width / 2;
  ctx.fillStyle = DISC_COLOR;
  ctx.beginPath();
  for (const p of patches) {
    const x = c + p.cx * scale;
    const y = c + p.cy * scale;
    ctx.moveTo(x + PATCH_R * scale, y);
    ctx.arc(x, y, PATCH_R * scale, 0, Math.PI * 2);
  }
  ctx.fill();
  const r = Math.max(1, DOT_R * scale);
  ctx.fillStyle = DOT_COLOR;
  ctx.beginPath();
  for (const p of patches) {
    for (const d of p.dots) {
      const x = c + (p.cx + d.x) * scale;
      const y = c + (p.cy + d.y) * scale;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
  }
  ctx.fill();
}

/** Level per trial, with each answer colored. */
function LevelChart({ state, won }: { state: EdgeMotionState; won: boolean }) {
  const n = state.trials.length;
  const w = 100 / n;
  const y = (l: number) => 37 - (l / MAX_LEVEL) * 34;
  const pts = state.records.map((r, i) => `${i * w + w / 2},${y(r.level)}`);
  const label = `Level per trial; now ${state.level + 1}`;
  return (
    <figure className="em-chart" aria-label={label}>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={label}>
        {pts.length > 1 && <polyline className="em-chart-line" points={pts.join(' ')} />}
        {state.records.map((r, i) => (
          <rect key={i} className={`em-chart-dot is-${r.result}`} x={i * w + w / 2 - 0.8} y={y(r.level) - 1.6} width={1.6} height={3.2} style={{ '--i': i } as CSSProperties}>
            <title>{`#${i + 1}: ${pctOf(r.distance)} out, ${r.difference}°, ${r.result === 'correct' ? 'right' : r.result === 'wrong' ? 'wrong' : 'no answer'}`}</title>
          </rect>
        ))}
      </svg>
      <figcaption className="muted small">
        {state.records.length ? (
          <>
            level <strong>{state.level + 1}</strong> of {MAX_LEVEL + 1}
          </>
        ) : won ? (
          'No answers'
        ) : (
          'Your level shows up here: higher is further out and a smaller angle'
        )}
      </figcaption>
    </figure>
  );
}

/** Where a point in field units sits, as a percentage of the field. */
const at = (v: number) => `${50 + (v / FIELD) * 50}%`;

export function Board({ state, phase, trial, shownPatches, feedback, nudge, slow, started, paused, won, canvasRef, onAnswer }: Props) {
  const active = started && !paused && !won;
  const s = won ? summarize(state) : null;
  const shown = phase === 'feedback' || phase === 'done' ? feedback?.record : undefined;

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

  // Targets: the live trial's spots while it runs, the last trial's after an answer.
  const centers =
    shown && shownPatches
      ? shownPatches.map((p) => ({ x: p.cx, y: p.cy }))
      : (phase === 'view' || phase === 'respond') && trial
        ? patchCenters(state.patches, currentStage(state).distance, trial.rotation)
        : [];

  let message: ReactNode = null;
  if (paused) message = <span className="muted">Paused: this trial starts over</span>;
  else if (shown) {
    message =
      shown.result === 'correct' ? (
        <span key={feedback!.key} className="em-feedback is-correct">
          Right · {pctOf(shown.distance)} out · {shown.difference}°
        </span>
      ) : (
        <span key={feedback!.key} className={`em-feedback is-${shown.result}`}>
          {shown.result === 'wrong' ? 'Not that one' : 'Too slow'}: the odd one is ringed in green
        </span>
      );
  } else if (nudge && phase === 'fix') {
    message = (
      <span key={nudge} className="em-nudge">
        Wait for the dots
      </span>
    );
  } else if (phase === 'respond') message = <span className="muted">Which patch moved differently?</span>;
  else if (phase === 'fix' || phase === 'view') message = <span className="muted">Eyes on the middle</span>;

  const down = (i: number) => (e: ReactPointerEvent) => {
    e.preventDefault();
    if (active) onAnswer(i, e);
  };

  return (
    <div className={`em-board${won ? ' is-won' : ''}`}>
      <div className="em-progress" aria-hidden>
        <span style={{ '--p': state.records.length / state.trials.length } as CSSProperties} />
      </div>
      <div className="em-stage">
        <div className="em-field" role="group" aria-label="Patches of moving dots around the middle">
          <canvas ref={canvasRef} className="em-canvas" aria-hidden />
          {shown && shownPatches && (
            <svg className="em-arrows" viewBox={`${-FIELD} ${-FIELD} ${2 * FIELD} ${2 * FIELD}`} aria-hidden>
              {shownPatches.map((p, i) => {
                const a = (p.angle * Math.PI) / 180;
                const dx = Math.cos(a) * PATCH_R * 0.62;
                const dy = Math.sin(a) * PATCH_R * 0.62;
                return (
                  <g key={`${feedback?.key}-${i}`} className={i === shown.odd ? 'is-odd' : undefined}>
                    <line x1={p.cx - dx} y1={p.cy - dy} x2={p.cx + dx} y2={p.cy + dy} />
                    <path transform={`translate(${p.cx + dx} ${p.cy + dy}) rotate(${p.angle})`} d="M0 0 L-3.6 -2.6 L-3.6 2.6 Z" />
                  </g>
                );
              })}
            </svg>
          )}
          {started && !won && <span className="em-fix" aria-hidden />}
          {centers.map((c, i) => {
            const mark = shown ? (i === shown.odd ? ' is-answer' : i === shown.answer ? ' is-wrong' : '') : '';
            return (
              <button
                key={i}
                type="button"
                className={`em-patch${phase === 'respond' ? ' is-target' : ''}${mark}`}
                style={{ left: at(c.x), top: at(c.y), width: `${PATCH_R}%`, height: `${PATCH_R}%`, '--n': i } as CSSProperties}
                disabled={!active || !!shown}
                aria-label={`Patch ${i + 1}`}
                onPointerDown={down(i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (active) onAnswer(i, e);
                  }
                }}
              >
                {phase === 'respond' ? i + 1 : ''}
              </button>
            );
          })}
          {!started && (
            <div className="em-overlay em-intro">
              <span>Keep your eyes on the middle. Patches of dots drift the same way around it, except one: tap the odd one out.</span>
              {slow && (
                <span className="em-warning small" role="note">
                  This game needs movement. Reduced motion is on, so the dots move at half speed. Skip this game if moving dots bother you.
                </span>
              )}
            </div>
          )}
          {won && s && (
            <div className="em-overlay em-done">
              <strong>Done!</strong>
              <span className="muted small">
                {s.accuracy}% right
                {s.correct ? ` · farthest ${pctOf(s.farthest)} · smallest angle ${s.smallestDifference}° · median ${s.medianRtMs} ms` : ''}
              </span>
            </div>
          )}
        </div>
        <div className="em-status" aria-live="polite">
          {won ? null : message}
        </div>
      </div>
      <LevelChart state={state} won={won} />
      <p className="em-hint muted small">
        Tap the patch or press its number (1–{state.patches}). After two right answers in a row the patches move further out or the odd one’s angle gets smaller; after a miss, the other way.
      </p>
    </div>
  );
}
