import type { CSSProperties } from 'react';
import type { SameLastState, SameLastSummary } from './engine';
import { SymbolView } from './symbols';

export type Phase = 'first' | 'gap' | 'stim';

/** Feedback for the last answer, with a key so the same kind can flash twice in a row. */
export interface Flash {
  kind: 'correct' | 'wrong';
  key: number;
}

interface Props {
  state: SameLastState;
  phase: Phase;
  started: boolean;
  won: boolean;
  flash: Flash | null;
  /** 1 → 0 */
  timeLeft: number;
  secondsLeft: number;
  /** Multiplier the next right answer earns. */
  multiplier: number;
  summary: SameLastSummary | null;
  onAnswer: (same: boolean) => void;
}

/** Results shown in the strip: only the latest ones, so it never grows past two rows. */
const STRIP_MAX = 40;

export function Board({ state, phase, started, won, flash, timeLeft, secondsLeft, multiplier, summary, onAnswer }: Props) {
  const n = state.answers.length;
  const playing = started && !won;
  const strip = state.answers.slice(-STRIP_MAX);
  const low = playing && secondsLeft <= 10;
  let stage;
  if (won && summary) {
    stage = (
      <span className="sl-done">
        <strong>Time!</strong>
        <span className="muted small">
          {summary.correct} right · {summary.accuracy}% · best streak {summary.bestStreak}
        </span>
      </span>
    );
  } else if (!started) {
    stage = <span className="sl-ready">READY</span>;
  } else if (phase === 'first') {
    stage = (
      <span className="sl-card-wrap">
        <SymbolView key="first" id={state.symbols[0]} className="sl-symbol" />
        <span className="sl-caption">Remember this one</span>
      </span>
    );
  } else if (phase === 'stim') {
    stage = <SymbolView key={n} id={state.symbols[n + 1]} className="sl-symbol" />;
  } else {
    stage = null;
  }
  return (
    <div className={`sl-board${won ? ' is-won' : ''}${low ? ' is-low' : ''}`}>
      <div className="sl-top">
        <span className={`sl-chip${multiplier > 1 ? ' is-hot' : ''}`} key={multiplier}>
          ×{multiplier}
        </span>
        <span className="sl-chip sl-clock" aria-label={`${secondsLeft} seconds left`}>
          {secondsLeft}s
        </span>
      </div>
      <div className="sl-timebar" aria-hidden>
        <span style={{ '--p': timeLeft } as CSSProperties} />
      </div>
      <p className="sl-legend">
        Same as the <strong>last</strong> one?
      </p>
      <div className="sl-stage">
        <div className={`sl-inner${flash && !won ? ` flash-${flash.kind}` : ''}`} key={flash?.key ?? 0}>
          {stage}
        </div>
      </div>
      <div className="sl-answers" role="group" aria-label="Answer">
        {[false, true].map((same) => (
          <button
            key={String(same)}
            type="button"
            className={`sl-answer ${same ? 'is-yes' : 'is-no'}`}
            disabled={!playing}
            aria-label={same ? 'Yes, the same (right arrow)' : 'No, different (left arrow)'}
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
      <div className="sl-strip" aria-hidden>
        {strip.map((a, i) => (
          <span key={n - strip.length + i} className={a.correct ? 'is-correct' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
      <p className="sl-hint muted small">← No (different) · → Yes (the same). Only the symbol just before counts.</p>
    </div>
  );
}
