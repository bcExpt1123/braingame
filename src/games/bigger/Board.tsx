import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { exprText, type Answer, type BiggerState, type BiggerSummary, type Choice } from './engine';

/** Feedback for the last answer, with a key so the same kind can flash twice in a row. */
export interface Flash {
  kind: 'correct' | 'wrong';
  key: number;
}

interface Props {
  state: BiggerState;
  started: boolean;
  won: boolean;
  flash: Flash | null;
  /** The answer just given, shown worked out under the pair. */
  last: Answer | null;
  /** 1 → 0 */
  timeLeft: number;
  secondsLeft: number;
  streak: number;
  summary: BiggerSummary | null;
  onAnswer: (choice: Choice) => void;
}

const STRIP_MAX = 40;

/** Pointer-down answers (a speed game can't wait for click); Enter/Space for keyboard users on a focused button. */
function answerHandlers(choice: Choice, onAnswer: (c: Choice) => void) {
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      onAnswer(choice);
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onAnswer(choice);
      }
    },
  };
}

export function Board({ state, started, won, flash, last, timeLeft, secondsLeft, streak, summary, onAnswer }: Props) {
  const n = state.answers.length;
  const playing = started && !won;
  const low = playing && secondsLeft <= 10;
  const strip = state.answers.slice(-STRIP_MAX);
  const showPair = started && !won;
  return (
    <div className={`wb-board${won ? ' is-won' : ''}${low ? ' is-low' : ''}`}>
      <div className="wb-top">
        <span className={`wb-chip${streak >= 3 ? ' is-hot' : ''}`} key={streak >= 3 ? streak : 0}>
          {streak >= 3 ? `🔥 ${streak} in a row` : `Streak ${streak}`}
        </span>
        <span className="wb-chip wb-clock" aria-label={`${secondsLeft} seconds left`}>
          {secondsLeft}s
        </span>
      </div>
      <div className="wb-timebar" aria-hidden>
        <span style={{ '--p': timeLeft } as CSSProperties} />
      </div>
      <p className="wb-legend">
        Which is <strong>bigger</strong>?
      </p>
      {/* Nothing focusable is keyed: the buttons stay mounted so keyboard focus survives each answer. */}
      <div className="wb-stage">
        {flash && !won && <span className={`wb-flash is-${flash.kind}`} key={flash.key} aria-hidden />}
        {won && summary ? (
          <span className="wb-done">
            <strong>Time!</strong>
            <span className="muted small">
              {summary.correct} right · {summary.accuracy}% · best streak {summary.bestStreak}
            </span>
          </span>
        ) : (
          <div className="wb-pair" role="group" aria-label="Tap the bigger side">
            {(['left', 'right'] as const).map((side) => (
              <button
                key={side}
                type="button"
                className={`wb-side is-${side}`}
                disabled={!playing}
                aria-label={showPair ? `${exprText(state.pair[side])} (${side === 'left' ? 'left' : 'right'} arrow)` : side}
                {...answerHandlers(side, onAnswer)}
              >
                {/* Keyed text, not the button, so the new pair deals in without the button losing focus. */}
                <span className="wb-expr" key={n}>
                  {showPair ? exprText(state.pair[side]) : '?'}
                </span>
              </button>
            ))}
            <span className="wb-vs" aria-hidden>
              vs
            </span>
          </div>
        )}
      </div>
      {state.allowEqual && (
        <button type="button" className="wb-equal" disabled={!playing} aria-label="Equal (down arrow or =)" {...answerHandlers('equal', onAnswer)}>
          = Equal
        </button>
      )}
      <p className={`wb-last small${last ? (last.correct ? ' is-correct' : ' is-wrong') : ''}`} key={flash?.key ?? 0} aria-live="polite">
        {last && !won ? `${last.correct ? '✓' : '✗'} ${last.text.replace(' vs ', ' ? ')} → ${last.values}` : ' '}
      </p>
      <div className="wb-strip" aria-hidden>
        {strip.map((a, i) => (
          <span key={n - strip.length + i} className={a.correct ? 'is-correct' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
      <p className="wb-hint muted small">Tap a side or press ← / →{state.allowEqual ? '; ↓ or = for Equal' : ''}.</p>
    </div>
  );
}
