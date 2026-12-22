import type { CSSProperties } from 'react';
import type { RealWordState, RealWordSummary } from './engine';

/** Feedback for the last answer, with a key so the same kind can flash twice in a row. */
export interface Flash {
  kind: 'correct' | 'wrong';
  key: number;
}

interface Props {
  state: RealWordState;
  /** Is the current word on screen (not the blank before it)? */
  shown: boolean;
  started: boolean;
  won: boolean;
  flash: Flash | null;
  /** 1 → 0 */
  timeLeft: number;
  secondsLeft: number;
  summary: RealWordSummary | null;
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
      <span className="rw-done">
        <strong>Time!</strong>
        <span className="muted small">
          {summary.correct} right · {summary.accuracy}% · {summary.perMinute} a minute
        </span>
        <span className="muted small">
          Median time: real {summary.medianRealMs ? `${summary.medianRealMs} ms` : '—'} · made-up {summary.medianFakeMs ? `${summary.medianFakeMs} ms` : '—'}
        </span>
      </span>
    );
  } else if (!started) {
    stage = <span className="rw-ready">READY</span>;
  } else if (shown) {
    stage = (
      <span key={n} className="rw-item">
        {state.current.text}
      </span>
    );
  }
  return (
    <div className={`rw-board${won ? ' is-won' : ''}${low ? ' is-low' : ''}`}>
      <div className="rw-top">
        <span className="rw-chip">{n} answered</span>
        <span className="rw-chip rw-clock" aria-label={`${secondsLeft} seconds left`}>
          {secondsLeft}s
        </span>
      </div>
      <div className="rw-timebar" aria-hidden>
        <span style={{ '--p': timeLeft } as CSSProperties} />
      </div>
      <p className="rw-legend">Is it a <strong>real word</strong>?</p>
      <div className="rw-stage">
        <div className={`rw-inner${flash && !won ? ` flash-${flash.kind}` : ''}`} key={flash?.key ?? 0}>
          {stage}
        </div>
      </div>
      <div className="rw-answers" role="group" aria-label="Answer">
        {[false, true].map((yes) => (
          <button
            key={String(yes)}
            type="button"
            className="rw-answer"
            disabled={!playing}
            aria-label={yes ? 'Real (right arrow)' : 'Made up (left arrow)'}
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
            <span aria-hidden>{yes ? '→' : '←'}</span> {yes ? 'Real' : 'Made up'}
          </button>
        ))}
      </div>
      <div className="rw-strip" aria-hidden>
        {strip.map((a, i) => (
          <span key={n - strip.length + i} className={a.correct ? 'is-correct' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
      <p className="rw-hint muted small">← Made up · → Real.</p>
    </div>
  );
}
