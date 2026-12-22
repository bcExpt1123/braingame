import type { CSSProperties } from 'react';
import { SymbolView } from '../samelast/symbols';
import type { SamePlaceState, SamePlaceSummary } from './engine';

/** first: the shape to remember; gap: blank; show: the shape to answer; wait: it is gone, the answer is open. */
export type Phase = 'first' | 'gap' | 'show' | 'wait';

/** Feedback for the last answer, with a key so the same kind can flash twice in a row. */
export interface Flash {
  kind: 'correct' | 'wrong';
  key: number;
}

interface Props {
  state: SamePlaceState;
  phase: Phase;
  started: boolean;
  won: boolean;
  flash: Flash | null;
  /** 1 → 0 */
  timeLeft: number;
  secondsLeft: number;
  /** Multiplier the next right answer earns. */
  multiplier: number;
  summary: SamePlaceSummary | null;
  onAnswer: (same: boolean) => void;
}

/** Only the latest results are shown, so the strip never grows past two rows. */
const STRIP_MAX = 40;

export function Board({ state, phase, started, won, flash, timeLeft, secondsLeft, multiplier, summary, onAnswer }: Props) {
  const n = state.answers.length;
  const grid = state.settings.grid;
  const playing = started && !won;
  const item = !playing ? null : phase === 'first' ? state.items[0] : phase === 'show' ? state.items[n + 1] : null;
  const strip = state.answers.slice(-STRIP_MAX);
  const low = playing && secondsLeft <= 10;
  return (
    <div className={`sp-board${won ? ' is-won' : ''}${low ? ' is-low' : ''}`}>
      <div className="sp-top">
        <span className={`qm-chip${multiplier > 1 ? ' is-hot' : ''}`} key={multiplier}>
          ×{multiplier}
        </span>
        <span className="qm-chip sp-clock" aria-label={`${secondsLeft} seconds left`}>
          {secondsLeft}s
        </span>
      </div>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': timeLeft } as CSSProperties} />
      </div>
      <p className="sp-legend">
        {playing && phase === 'first' ? (
          'Remember this spot'
        ) : (
          <>
            Same <strong>spot</strong> as the last one?
          </>
        )}
      </p>
      <div className="sp-stage">
        <div className={`sp-grid${flash && !won ? ` flash-${flash.kind}` : ''}`} key={flash?.key ?? 0} style={{ '--n': grid } as CSSProperties}>
          {Array.from({ length: grid * grid }, (_, i) => (
            <span key={i} className="sp-cell" style={{ '--i': Math.floor(i / grid) + (i % grid) } as CSSProperties}>
              {item?.place === i && <SymbolView key={phase === 'first' ? 'first' : n} id={item.shape} className="sp-shape" />}
            </span>
          ))}
        </div>
        {won && summary && (
          <span className="sp-done">
            <strong>Time!</strong>
            <span className="small">
              {summary.correct} right · {summary.accuracy}% · best streak {summary.bestStreak}
            </span>
            {state.settings.distractors && summary.conflictMs > 0 && summary.agreeMs > 0 && (
              <span className="small">
                Median {summary.conflictMs} ms when the shape misled, {summary.agreeMs} ms when it didn’t
              </span>
            )}
          </span>
        )}
      </div>
      <div className="sp-answers" role="group" aria-label="Answer">
        {[false, true].map((same) => (
          <button
            key={String(same)}
            type="button"
            className={`sp-answer ${same ? 'is-yes' : 'is-no'}`}
            disabled={!playing}
            aria-label={same ? 'Yes, the same spot (right arrow)' : 'No, a different spot (left arrow)'}
            onPointerDown={(e) => {
              // Pointer-down: a reaction-time game can't wait for click. Only the main button answers.
              if (e.button !== 0) return;
              e.preventDefault();
              onAnswer(same);
            }}
            onKeyDown={(e) => {
              if (e.repeat) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onAnswer(same);
              }
            }}
          >
            <span aria-hidden>{same ? '→' : '←'}</span> {same ? 'Yes' : 'No'}
          </button>
        ))}
      </div>
      <div className="sp-strip" aria-hidden>
        {strip.map((a, i) => (
          <span key={n - strip.length + i} className={a.correct ? 'is-correct' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
      <p className="sp-hint muted small">
        ← No (a different spot) · → Yes (the same spot).{state.settings.distractors && ' Ignore the shape and its color.'}
      </p>
    </div>
  );
}
