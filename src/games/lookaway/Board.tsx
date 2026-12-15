import type { CSSProperties, ReactNode, PointerEvent as ReactPointerEvent } from 'react';
import type { Phase } from './LookAwayGame';
import { ARROW_GLYPH, arrowSide, MAX_DISPLAY_MS, MIN_DISPLAY_MS, summarize, type Dir, type LookAwayState, type Side, type Trial, type TrialRecord } from './engine';
import { rulesOf, type Mode } from './settings';

export interface Feedback {
  record: TrialRecord;
  key: number;
}

interface Props {
  state: LookAwayState;
  mode: Mode;
  trial: Trial | undefined;
  phase: Phase;
  feedback: Feedback | null;
  /** Bumps when you answer before the arrow. */
  nudge: number;
  started: boolean;
  paused: boolean;
  won: boolean;
  onAnswer: (dir: Dir, e: { timeStamp: number }) => void;
}

/** The stage is a fixed 400 × 160 space: a cross in the middle and a box on each side. */
const W = 400;
const H = 160;
const BOX = 50;
const BOX_X: Record<Side, number> = { left: 62, right: W - 62 };
const ROT: Record<Dir, number> = { right: 0, down: 90, left: 180, up: 270 };
const DISTANCE_TIP = 'Sit about an arm’s length (50–60 cm) from the screen, and keep your eyes on the + until the flash.';

/** A small arrow pointing `dir`, centered on (0, 0). */
function Arrow({ dir, className }: { dir: Dir; className?: string }) {
  return (
    <path className={className} transform={`rotate(${ROT[dir]})`} d="M-9,0 H8 M2,-6 L8.5,0 L2,6" />
  );
}

/** All four arrows on top of one another: hides what was there. */
function Mask() {
  return (
    <g className="la-mask">
      {(['up', 'down', 'left', 'right'] as Dir[]).map((d) => (
        <Arrow key={d} dir={d} />
      ))}
      <path d="M-9,-9 L9,9 M9,-9 L-9,9" />
    </g>
  );
}

/** Display time per trial on a log scale, one line per rule. */
function DisplayChart({ state, won }: { state: LookAwayState; won: boolean }) {
  const n = state.trials.length;
  const w = 100 / n;
  const y = (ms: number) => 38 - (Math.log(ms / MIN_DISPLAY_MS) / Math.log(MAX_DISPLAY_MS / MIN_DISPLAY_MS)) * 36;
  const s = summarize(state);
  const parts = (['toward', 'away'] as const).flatMap((rule) => {
    const r = s[rule];
    return r ? [`${rule} ${r.finalDisplayMs} ms`] : [];
  });
  const label = `Arrow display time per trial (log scale); now ${parts.join(', ')}`;
  return (
    <figure className="la-chart" aria-label={label}>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={label}>
        {(['toward', 'away'] as const).map((rule) => {
          const pts = state.records.map((r, i) => (r.rule === rule ? `${i * w + w / 2},${y(r.displayMs)}` : null)).filter(Boolean);
          return pts.length > 1 ? <polyline key={rule} className={`la-chart-line is-${rule}`} points={pts.join(' ')} /> : null;
        })}
        {state.records.map((r, i) => (
          <rect key={i} className={`la-chart-dot is-${r.rule} is-${r.result}`} x={i * w + w / 2 - 0.9} y={y(r.displayMs) - 1.6} width={1.8} height={3.2} style={{ '--i': i } as CSSProperties}>
            <title>{`#${i + 1} ${r.rule}: ${r.displayMs} ms, ${r.result === 'correct' ? 'right' : r.result === 'wrong' ? 'wrong' : 'no answer'}`}</title>
          </rect>
        ))}
      </svg>
      <figcaption className="muted small">
        {state.records.length ? (
          <>
            display time now{' '}
            {(['toward', 'away'] as const)
              .filter((rule) => s[rule])
              .map((rule, i) => (
                <span key={rule}>
                  {i > 0 && ' · '}
                  <span className={`la-key is-${rule}`}>{rule}</span> <strong>{s[rule]!.finalDisplayMs} ms</strong>
                </span>
              ))}
          </>
        ) : won ? (
          'No answers'
        ) : (
          'The arrow’s display time shows up here: lower is better'
        )}
      </figcaption>
    </figure>
  );
}

export function Board({ state, mode, trial, phase, feedback, nudge, started, paused, won, onAnswer }: Props) {
  const active = started && !paused && !won;
  const running = active && trial && phase !== 'hold' && phase !== 'done';
  const side = trial ? arrowSide(trial) : null;
  const s = won ? summarize(state) : null;
  const shownRecord = phase === 'feedback' || phase === 'done' ? feedback?.record : undefined;

  let message: ReactNode = null;
  if (paused) message = <span className="muted">Paused: this trial starts over</span>;
  else if (shownRecord) {
    const r = shownRecord;
    message =
      r.result === 'correct' ? (
        <span key={feedback!.key} className="la-feedback is-correct">
          Right · {r.rtMs} ms
        </span>
      ) : (
        <span key={feedback!.key} className={`la-feedback is-${r.result}`}>
          {r.result === 'wrong' ? 'Wrong' : 'Too slow'}: it pointed {ARROW_GLYPH[r.dir]}
        </span>
      );
  } else if (nudge && (phase === 'fix' || phase === 'cue' || phase === 'gap')) {
    message = (
      <span key={nudge} className="la-nudge">
        Wait for the arrow
      </span>
    );
  } else if (phase === 'mask') message = <span className="muted">Which way did it point?</span>;

  const down = (dir: Dir) => (e: ReactPointerEvent) => {
    e.preventDefault();
    if (active) onAnswer(dir, e);
  };
  // In feedback, show the arrow where it was, colored by the answer.
  const revealSide = shownRecord ? (arrowSide(shownRecord) as Side) : null;

  return (
    <div className={`la-board${won ? ' is-won' : ''}`}>
      <div className="la-progress" aria-hidden>
        <span style={{ '--p': state.records.length / state.trials.length } as CSSProperties} />
      </div>
      <div className="la-stage">
        {running && trial && (
          <div className={`la-rule is-${trial.rule}`}>{trial.rule === 'toward' ? 'Look toward the flash' : 'Look away from the flash'}</div>
        )}
        {/* Up top: the shell's Start button covers the middle of the board before play. */}
        {!started && <p className="la-tip">{DISTANCE_TIP}</p>}
        <svg className="la-field" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="A cross in the middle with a box on each side">
          <g className="la-fix" transform={`translate(${W / 2} ${H / 2})`}>
            <path d="M-8,0 H8 M0,-8 V8" />
          </g>
          {(['left', 'right'] as Side[]).map((sd) => {
            const cue = running && phase === 'cue' && trial.cueSide === sd;
            return (
              <g key={sd} transform={`translate(${BOX_X[sd]} ${H / 2})`}>
                <rect className={`la-box${cue ? ' is-cue' : ''}`} x={-BOX / 2} y={-BOX / 2} width={BOX} height={BOX} rx="8" />
                {running && phase === 'arrow' && side === sd && <Arrow dir={trial.dir} className="la-arrow" />}
                {running && phase === 'mask' && <Mask />}
                {revealSide === sd && shownRecord && <Arrow dir={shownRecord.dir} className={`la-arrow la-reveal is-${shownRecord.result}`} />}
              </g>
            );
          })}
        </svg>
        {won && s ? (
          <div className="la-done">
            <strong>Done!</strong>
            <span className="muted small">
              {s.accuracy}% right
              {s.correct ? ` · median ${s.medianRtMs} ms` : ''}
              {rulesOf(mode).map((rule) => ` · ${rule} ${s[rule]?.finalDisplayMs} ms`)}
            </span>
          </div>
        ) : (
          <div className="la-status" aria-live="polite">
            {message}
          </div>
        )}
      </div>
      <div className="la-pad" role="group" aria-label="Which way the arrow pointed">
        {(['up', 'left', 'right', 'down'] as Dir[]).map((d) => (
          <button
            key={d}
            type="button"
            className={`btn la-btn is-${d}`}
            disabled={!active}
            aria-label={`Pointed ${d}`}
            onPointerDown={down(d)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (active) onAnswer(d, e);
              }
            }}
          >
            {ARROW_GLYPH[d]}
          </button>
        ))}
      </div>
      <DisplayChart state={state} won={won} />
      <p className="la-hint muted small">
        Keep your eyes on the + until the flash, then find the arrow{mode === 'toward' ? ' on the same side' : mode === 'away' ? ' on the other side' : ''}. Answer
        with the arrow keys or the buttons. {DISTANCE_TIP.split(',')[0]}.
      </p>
    </div>
  );
}
