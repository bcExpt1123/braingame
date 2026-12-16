import type { CSSProperties, ReactNode, PointerEvent as ReactPointerEvent } from 'react';
import type { Phase } from './FaintFindGame';
import { BASE_GREY, MAX_CONTRAST, MIN_CONTRAST, pct, SPOTS, summarize, threshold, type FaintFindState, type Spot, type TrialRecord } from './engine';

export interface Feedback {
  record: TrialRecord;
  key: number;
}

interface Props {
  state: FaintFindState;
  phase: Phase;
  feedback: Feedback | null;
  /** Bumps when you answer before the patch. */
  nudge: number;
  started: boolean;
  paused: boolean;
  won: boolean;
  setCanvas: (spot: Spot, el: HTMLCanvasElement | null) => void;
  onAnswer: (spot: Spot, e: { timeStamp: number }) => void;
}

const SCREEN_NOTE = 'Results depend on your screen, its brightness and the room light, so compare only with your own past runs on the same setup.';
const SPOT_NAME: Record<Spot, string> = { up: 'top', left: 'left', right: 'right', down: 'bottom' };

/** Contrast per trial on a log scale: the staircase. Reversals are ringed; the threshold is a dashed line. */
function StaircaseChart({ state, won }: { state: FaintFindState; won: boolean }) {
  const recs = state.records;
  const slots = Math.max(20, recs.length);
  const w = 100 / slots;
  const y = (c: number) => 38 - (Math.log(c / MIN_CONTRAST) / Math.log(MAX_CONTRAST / MIN_CONTRAST)) * 36;
  const th = threshold(state);
  const label = recs.length ? `Contrast per trial (log scale), now ${pct(state.contrast)}${th != null ? `, threshold ${pct(th)}` : ''}` : 'Contrast per trial';
  return (
    <figure className="ff-chart" aria-label={label}>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={label}>
        {won && th != null && <line className="ff-chart-threshold" x1="0" x2="100" y1={y(th)} y2={y(th)} />}
        {recs.length > 1 && <polyline className="ff-chart-line" points={recs.map((r, i) => `${i * w + w / 2},${y(r.contrast)}`).join(' ')} />}
        {recs.map((r, i) => (
          <rect
            key={i}
            className={`ff-chart-dot is-${r.result}${r.reversal ? ' is-reversal' : ''}`}
            x={i * w + w / 2 - 0.9}
            y={y(r.contrast) - 1.6}
            width={1.8}
            height={3.2}
            style={{ '--i': i } as CSSProperties}
          >
            <title>{`#${i + 1}: ${pct(r.contrast)}, ${r.result === 'correct' ? 'right' : r.result === 'wrong' ? 'wrong' : 'no answer'}${r.reversal ? ' (reversal)' : ''}`}</title>
          </rect>
        ))}
      </svg>
      <figcaption className="muted small">
        {recs.length ? (
          <>
            contrast now <strong>{pct(state.contrast)}</strong> · reversals {state.reversals.length}/{state.target}
            {won && th != null && (
              <>
                {' '}
                · threshold <strong>{pct(th)}</strong>
              </>
            )}
          </>
        ) : (
          'The staircase shows up here: lower is fainter'
        )}
      </figcaption>
    </figure>
  );
}

export function Board({ state, phase, feedback, nudge, started, paused, won, setCanvas, onAnswer }: Props) {
  const active = started && !paused && !won;
  const s = won ? summarize(state) : null;
  const shown = phase === 'feedback' || phase === 'done' ? feedback?.record : undefined;

  let message: ReactNode = null;
  if (paused) message = <span className="muted">Paused: this trial starts over</span>;
  else if (shown) {
    message =
      shown.result === 'correct' ? (
        <span key={feedback!.key} className="ff-feedback is-correct">
          Right · {pct(shown.contrast)}
        </span>
      ) : (
        <span key={feedback!.key} className={`ff-feedback is-${shown.result}`}>
          {shown.result === 'wrong' ? 'Missed' : 'Too slow'}: it was at the {SPOT_NAME[shown.spot]}
        </span>
      );
  } else if (nudge && phase === 'fix') {
    message = (
      <span key={nudge} className="ff-nudge">
        Wait for the patch
      </span>
    );
  } else if (phase === 'wait') message = <span>Where was it?</span>;
  else if (active && phase !== 'hold') message = <span>Watch the dot</span>;

  const down = (spot: Spot) => (e: ReactPointerEvent) => {
    e.preventDefault();
    if (active) onAnswer(spot, e);
  };

  return (
    <div className={`ff-board${won ? ' is-won' : ''}`}>
      <div className="ff-stage" style={{ '--ff-grey': `rgb(${BASE_GREY} ${BASE_GREY} ${BASE_GREY})` } as CSSProperties}>
        <div className="ff-fix" aria-hidden />
        {SPOTS.map((spot) => {
          const mark = shown ? (spot === shown.spot ? (shown.result === 'correct' ? ' is-right' : ' is-target') : spot === shown.answer ? ' is-wrong' : '') : '';
          return (
            <button
              key={spot}
              type="button"
              className={`ff-spot at-${spot}${mark}`}
              disabled={!active}
              aria-label={`The ${SPOT_NAME[spot]} spot`}
              onPointerDown={down(spot)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (active) onAnswer(spot, e);
                }
              }}
            >
              <canvas ref={(el) => setCanvas(spot, el)} className="ff-canvas" aria-hidden />
            </button>
          );
        })}
        {won && s && (
          <div className="ff-done">
            <strong>{s.thresholdPct != null ? pct(s.thresholdPct) : 'Done!'}</strong>
            <span className="small">contrast threshold · {s.accuracy}% right in {s.trials} trials</span>
            <span className="small ff-note">{SCREEN_NOTE}</span>
          </div>
        )}
      </div>
      <div className="ff-status" aria-live="polite">
        {message}
      </div>
      <StaircaseChart state={state} won={won} />
      <p className="ff-hint muted small">
        Keep your eyes on the dot. A faint striped patch fades in and out at one of the four circles: tap it or press the arrow key that points to it. If you are not
        sure, guess. {won ? '' : SCREEN_NOTE}
      </p>
    </div>
  );
}
