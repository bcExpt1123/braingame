import type { CSSProperties } from 'react';
import { ARROW, FLOCK_SIZE, isDone, MIDDLE, summarize, type Dir, type FlockState, type Trial, type TrialResult } from './engine';
import { RESPONSE_MS } from './settings';

/** Feedback for the last trial, with a key so the same kind can flash twice in a row. */
export interface Flash {
  kind: TrialResult;
  key: number;
}

interface Props {
  state: FlockState;
  dirs: readonly Dir[];
  /** False before Start. */
  started: boolean;
  paused: boolean;
  won: boolean;
  /** The trial on screen, or null during the gap. */
  trial: Trial | null;
  flash: Flash | null;
  onAnswer: (dir: Dir) => void;
}

const FLASH_TEXT: Record<TrialResult, string> = { correct: 'Right', wrong: 'Wrong way', miss: 'Too slow' };
const DIR_LABEL: Record<Dir, string> = { left: 'Left', right: 'Right', up: 'Up', down: 'Down' };

/** One arrow pointing right, drawn in a 100 × 100 box; CSS turns it to its direction. */
function Arrow({ dir }: { dir: Dir }) {
  return (
    <svg className="fa-arrow" data-dir={dir} viewBox="0 0 100 100" aria-hidden>
      <path d="M12 40 H58 V22 L92 50 L58 78 V60 H12 Z" strokeLinejoin="round" />
    </svg>
  );
}

export function Board({ state, dirs, started, paused, won, trial, flash, onAnswer }: Props) {
  const answered = state.responses.length;
  const done = isDone(state);
  const s = won ? summarize(state) : null;
  const playing = started && !won && !done;
  return (
    <div className={`fa-board${won ? ' is-won' : ''}`}>
      <div className="fa-progress" aria-hidden>
        <span style={{ '--p': answered / state.trials.length } as CSSProperties} />
      </div>
      <p className="fa-legend">
        Which way does the <strong>middle</strong> arrow point?
      </p>
      <div className="fa-stage" aria-live="off">
        <div className={`fa-inner${flash && !won ? ` flash-${flash.kind}` : ''}`} key={flash?.key ?? 0}>
          {won && s ? (
            <span className="fa-done">
              <strong>Done!</strong>
              <span className="muted small">
                {s.accuracy}% right
                {s.congruentRtMs && s.incongruentRtMs
                  ? ` · ${Math.abs(s.interferenceMs)} ms ${s.interferenceMs >= 0 ? 'slower' : 'faster'} when the arrows disagree`
                  : ''}
              </span>
            </span>
          ) : !started ? (
            <span className="fa-ready">READY</span>
          ) : trial ? (
            <div
              key={answered}
              className={`fa-flock${trial.drift ? ` drift-${trial.drift}` : ''}`}
              style={{ '--drift-ms': `${RESPONSE_MS}ms`, animationPlayState: paused ? 'paused' : undefined } as CSSProperties}
              role="img"
              aria-label={`Arrows: ${Array.from({ length: FLOCK_SIZE }, (_, i) => ARROW[i === MIDDLE ? trial.target : trial.flanker]).join(' ')}`}
            >
              {Array.from({ length: FLOCK_SIZE }, (_, i) => (
                <Arrow key={i} dir={i === MIDDLE ? trial.target : trial.flanker} />
              ))}
            </div>
          ) : (
            <span className="fa-fix" />
          )}
          {flash && !won && <span className={`fa-feedback is-${flash.kind}`}>{FLASH_TEXT[flash.kind]}</span>}
        </div>
      </div>
      <div className={`fa-answers dirs-${dirs.length}`} role="group" aria-label="Answer">
        {dirs.map((d) => (
          <button
            key={d}
            type="button"
            className={`fa-answer is-${d}`}
            disabled={!playing}
            aria-label={`${DIR_LABEL[d]} (arrow key)`}
            onPointerDown={(e) => {
              // Pointer-down: a reaction-time game can't wait for click. Only the main button answers.
              if (e.button !== 0) return;
              e.preventDefault();
              onAnswer(d);
            }}
            onKeyDown={(e) => {
              // A held key must not answer every trial on its own.
              if (e.repeat) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onAnswer(d);
              }
            }}
          >
            {ARROW[d]}
          </button>
        ))}
      </div>
      <div className="fa-strip" aria-hidden>
        {state.trials.map((t, i) => (
          <span
            key={i}
            // Only answered trials say whether the arrows disagreed; marking the rest would give them away.
            className={state.responses[i] ? `is-${state.responses[i].result}${t.congruent ? '' : ' is-mixed'}` : undefined}
            style={{ '--i': i } as CSSProperties}
          />
        ))}
      </div>
      <p className="fa-hint muted small">Arrow keys or the buttons answer. Ignore the outer arrows{state.trials.some((t) => t.drift) ? ' and the drift' : ''}.</p>
    </div>
  );
}
