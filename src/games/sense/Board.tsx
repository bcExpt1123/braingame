import type { CSSProperties } from 'react';
import type { SenseState, SenseSummary } from './engine';

/** Feedback for the last answer, with a key so the same kind can flash twice in a row. */
export interface Flash {
  kind: 'correct' | 'wrong';
  key: number;
}

interface Props {
  state: SenseState;
  /** Is the current sentence on screen (not the blank before it)? */
  shown: boolean;
  started: boolean;
  won: boolean;
  flash: Flash | null;
  /** 1 → 0 */
  timeLeft: number;
  secondsLeft: number;
  summary: SenseSummary | null;
  onAnswer: (yes: boolean) => void;
}

/** Results shown in the strip: only the latest ones, so it never grows past two rows. */
const STRIP_MAX = 40;

export function Board({ state, shown, started, won, flash, timeLeft, secondsLeft, summary, onAnswer }: Props) {
  const n = state.answers.length;
  const playing = started && !won;
  const strip = state.answers.slice(-STRIP_MAX);
  const low = playing && secondsLeft <= 10;
  let stage = null;
  if (won && summary) {
    stage = (
      <span className="sn-done">
        <strong>{state.answers.length === state.deck.length ? 'All read!' : 'Time!'}</strong>
        <span className="muted small">
          {summary.correct} right · {summary.accuracy}% · {summary.wordsPerMinute} words read a minute
        </span>
      </span>
    );
  } else if (!started) {
    stage = <span className="sn-ready">READY</span>;
  } else if (shown) {
    stage = (
      <span key={n} className="sn-item">
        {state.deck[n]?.text}
      </span>
    );
  }
  return (
    <div className={`sn-board${won ? ' is-won' : ''}${low ? ' is-low' : ''}`}>
      <div className="sn-top">
        <span className="sn-chip">{n} answered</span>
        <span className="sn-chip sn-clock" aria-label={`${secondsLeft} seconds left`}>
          {secondsLeft}s
        </span>
      </div>
      <div className="sn-timebar" aria-hidden>
        <span style={{ '--p': timeLeft } as CSSProperties} />
      </div>
      <p className="sn-legend">Does it <strong>make sense</strong>?</p>
      <div className="sn-stage">
        <div className={`sn-inner${flash && !won ? ` flash-${flash.kind}` : ''}`} key={flash?.key ?? 0}>
          {stage}
        </div>
      </div>
      <div className="sn-answers" role="group" aria-label="Answer">
        {[false, true].map((yes) => (
          <button
            key={String(yes)}
            type="button"
            className="sn-answer"
            disabled={!playing}
            aria-label={yes ? 'Sense (right arrow)' : 'Nonsense (left arrow)'}
            onPointerDown={(e) => {
              // Pointer-down: a speed game can't wait for click. Only the main button answers.
              if (e.button !== 0) return;
              e.preventDefault();
              onAnswer(yes);
            }}
            onKeyDown={(e) => {
              if (e.repeat) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onAnswer(yes);
              }
            }}
          >
            <span aria-hidden>{yes ? '→' : '←'}</span> {yes ? 'Sense' : 'Nonsense'}
          </button>
        ))}
      </div>
      <div className="sn-strip" aria-hidden>
        {strip.map((a, i) => (
          <span key={n - strip.length + i} className={a.correct ? 'is-correct' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
      <p className="sn-hint muted small">← Nonsense · → Sense.</p>
    </div>
  );
}
