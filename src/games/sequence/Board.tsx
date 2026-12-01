import { memo, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { bestSpan, expectedOrder, type SequenceState } from './engine';
import type { SequenceOrder } from './settings';

export type Phase = 'lead' | 'show' | 'input' | 'feedback' | 'done';

/** Last item tapped, with a key so the same cell can flash twice in a row. */
export interface Tap {
  item: number;
  kind: 'ok' | 'bad';
  key: number;
}

/** The attempt that just ended. */
export interface Feedback {
  correct: boolean;
  sequence: number[];
  entered: number[];
  order: SequenceOrder;
}

interface Props {
  state: SequenceState;
  grid: number;
  /** False before Start. */
  started: boolean;
  won: boolean;
  phase: Phase;
  /** Index into the sequence of the item lit right now during playback, or null. */
  litIndex: number | null;
  tap: Tap | null;
  feedback: Feedback | null;
  onPick: (item: number) => void;
}

const KEYPAD = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

/** pointer-down for speed on phones, plus Enter/Space for keyboard users. */
function pickHandlers(onPick: (item: number) => void, item: number) {
  return {
    onPointerDown: (e: PointerEvent) => {
      e.preventDefault();
      onPick(item);
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onPick(item);
      }
    },
  };
}

const Cell = memo(function Cell({
  item, grid, lit, tap, answer, onPick,
}: { item: number; grid: number; lit: boolean; tap?: 'ok' | 'bad'; answer: boolean; onPick: (i: number) => void }) {
  const row = Math.floor(item / grid);
  const col = item % grid;
  return (
    <button
      type="button"
      className={`sq-cell${lit ? ' is-lit' : ''}${tap ? ` tap-${tap}` : ''}${answer ? ' is-answer' : ''}`}
      style={{ '--d': row + col } as CSSProperties}
      aria-label={`Row ${row + 1}, column ${col + 1}`}
      {...pickHandlers(onPick, item)}
    />
  );
});

const Key = memo(function Key({ digit, index, tap, onPick }: { digit: number; index: number; tap?: 'ok' | 'bad'; onPick: (i: number) => void }) {
  return (
    <button
      type="button"
      className={`sq-key${digit === 0 ? ' sq-key-zero' : ''}${tap ? ` tap-${tap}` : ''}`}
      style={{ '--i': index } as CSSProperties}
      {...pickHandlers(onPick, digit)}
    >
      {digit}
    </button>
  );
});

function statusText(p: Props, best: number): string {
  const { state, started, won, phase, litIndex, feedback } = p;
  // The game ends with lives left only when the longest sequence was recalled.
  if (won) return state.livesLeft > 0 ? `Perfect! Span ${best}` : `Best span: ${best}`;
  if (!started) return 'Press Start';
  if (phase === 'lead') return 'Watch…';
  if (phase === 'show') return `Watch… ${litIndex != null ? litIndex + 1 : ''}`.trim();
  if (phase === 'input') return state.order === 'backward' ? 'Your turn: last to first' : 'Your turn';
  if (phase === 'feedback' && feedback) {
    if (feedback.correct) return `✓ Correct! Next: ${state.length} items`;
    return state.livesLeft > 0 ? `✗ Not quite · ${state.livesLeft} ${state.livesLeft === 1 ? 'life' : 'lives'} left` : '✗ Not quite · no lives left';
  }
  return '';
}

export function Board(props: Props) {
  const { state, grid, started, won, phase, litIndex, tap, feedback, onPick } = props;
  const best = bestSpan(state.rounds);
  const squares = state.mode === 'squares';
  const litItem = phase === 'show' && litIndex != null ? state.sequence[litIndex] : null;
  // After a mistake, mark the item that should have been entered.
  const answerItem =
    phase === 'feedback' && feedback && !feedback.correct
      ? expectedOrder({ sequence: feedback.sequence, order: feedback.order })[feedback.entered.length - 1]
      : null;
  const locked = phase !== 'input';
  const len = phase === 'feedback' && feedback ? feedback.sequence.length : state.length;
  const filled = phase === 'feedback' && feedback ? feedback.entered.length : phase === 'input' ? state.input.length : 0;

  return (
    <div className={`sq-board${won ? ' is-won' : ''}${locked ? ' is-locked' : ''}`} style={{ '--g': grid } as CSSProperties}>
      <div className="sq-top">
        <span className="qm-chip">Length {won ? best : state.length}</span>
        <span className="sq-lives" aria-label={`${state.livesLeft} of ${state.lives} lives left`}>
          {Array.from({ length: state.lives }, (_, i) => (
            <span key={i} className={i < state.livesLeft ? 'is-on' : 'is-off'} aria-hidden>
              ♥
            </span>
          ))}
        </span>
      </div>
      <p className={`sq-status${feedback && phase === 'feedback' ? (feedback.correct ? ' is-ok' : ' is-bad') : ''}`} aria-live="polite">
        {statusText(props, best)}
      </p>
      <div className="sq-dots" aria-hidden>
        {Array.from({ length: won ? 0 : len }, (_, i) => (
          <span
            key={i}
            className={`${i < filled ? 'is-filled' : ''}${phase === 'show' && i === litIndex ? ' is-now' : ''}${
              phase === 'feedback' && feedback && !feedback.correct && i === filled - 1 ? ' is-bad' : ''
            }`}
          />
        ))}
      </div>

      {squares ? (
        <div className={`sq-stage sq-grid${feedback && phase === 'feedback' && !feedback.correct ? ' is-wrong' : ''}`} role="group" aria-label="Squares">
          {Array.from({ length: grid * grid }, (_, i) => (
            <Cell
              key={tap?.item === i ? `${i}-${tap.key}` : i}
              item={i}
              grid={grid}
              lit={litItem === i}
              tap={tap?.item === i && (phase === 'input' || phase === 'feedback') ? tap.kind : undefined}
              answer={answerItem === i}
              onPick={onPick}
            />
          ))}
        </div>
      ) : (
        <>
          <div className={`sq-stage sq-display${feedback && phase === 'feedback' && !feedback.correct ? ' is-wrong' : ''}`}>
            {won ? (
              <span className="sq-done">Done!</span>
            ) : !started ? (
              <span className="sq-ready">READY</span>
            ) : phase === 'show' ? (
              litItem != null ? (
                <span className="sq-digit" key={litIndex}>
                  {litItem}
                </span>
              ) : (
                <span className="sq-fix" aria-hidden />
              )
            ) : phase === 'feedback' && feedback && !feedback.correct ? (
              <span className="sq-answer">
                It was <strong>{expectedOrder({ sequence: feedback.sequence, order: feedback.order }).join(' ')}</strong>
                {feedback.order === 'backward' && <span className="muted small"> (shown {feedback.sequence.join(' ')})</span>}
              </span>
            ) : phase === 'input' || phase === 'feedback' ? (
              <span className="sq-entry">
                {Array.from({ length: len }, (_, i) => {
                  const d = phase === 'feedback' && feedback ? feedback.entered[i] : state.input[i];
                  return (
                    <span key={i} className={d != null ? 'is-filled' : undefined}>
                      {d ?? ''}
                    </span>
                  );
                })}
              </span>
            ) : (
              <span className="sq-fix" aria-hidden />
            )}
          </div>
          <div className="sq-keypad" role="group" aria-label="Digits">
            {KEYPAD.map((d, i) => (
              <Key key={tap?.item === d ? `${d}-${tap.key}` : d} digit={d} index={i} tap={tap?.item === d ? tap.kind : undefined} onPick={onPick} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
