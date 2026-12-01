import { memo, type CSSProperties } from 'react';
import { currentPuzzle, isDone, KIND_LABEL, type NumSeqState, type Puzzle } from './engine';

export type KeyId = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'back' | 'enter';

/** The puzzle just answered, shown with its rule above the next one. */
export interface LastResult {
  puzzle: Puzzle;
  given: number;
  correct: boolean;
  key: number;
}

interface Props {
  state: NumSeqState;
  entry: string;
  /** False before Start: the first puzzle stays hidden. */
  started: boolean;
  won: boolean;
  last: LastResult | null;
  onKey: (key: KeyId) => void;
}

const KEYS: KeyId[] = ['7', '8', '9', '4', '5', '6', '1', '2', '3', 'back', '0', 'enter'];

const Key = memo(function Key({ id, index, onKey }: { id: KeyId; index: number; onKey: (k: KeyId) => void }) {
  const label = id === 'back' ? '⌫' : id === 'enter' ? '↵' : id;
  return (
    <button
      type="button"
      className={`ns-key${id === 'enter' ? ' ns-key-enter' : id === 'back' ? ' ns-key-back' : ''}`}
      style={{ '--i': index } as CSSProperties}
      aria-label={id === 'back' ? 'Delete' : id === 'enter' ? 'Submit' : id}
      onPointerDown={(e) => {
        // Pointer-down feels faster, and keeps focus (and the phone keyboard) away.
        e.preventDefault();
        onKey(id);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          onKey(id);
        }
      }}
    >
      {label}
    </button>
  );
});

export function Board({ state, entry, started, won, last, onKey }: Props) {
  const puzzle = currentPuzzle(state);
  const done = isDone(state);
  const answered = state.answers.length;
  return (
    <div className={`ns-board${won ? ' is-won' : ''}`}>
      <div className="ns-top">
        <span className="qm-chip">
          {done ? 'Done' : `Puzzle ${answered + 1}/${state.puzzles.length}`}
          {puzzle && started ? ` · level ${puzzle.level}` : ''}
        </span>
        <div className="ns-progress" aria-hidden>
          <span style={{ '--p': answered / state.puzzles.length } as CSSProperties} />
        </div>
      </div>
      <div className={`ns-stage${last && !won ? (last.correct ? ' flash-hit' : ' flash-miss') : ''}`} key={last?.key ?? 0}>
        {won ? (
          <span className="ns-done">Done!</span>
        ) : started && puzzle ? (
          <div className="ns-seq" key={answered} aria-label={`${puzzle.terms.join(', ')}, then what?`}>
            {puzzle.terms.map((t, i) => (
              <span key={i} className="ns-term" style={{ '--i': i } as CSSProperties}>
                {t}
              </span>
            ))}
            <span className={`ns-term ns-answer${entry ? ' is-typed' : ''}`} style={{ '--i': puzzle.terms.length } as CSSProperties}>
              {entry || '?'}
            </span>
          </div>
        ) : (
          <span className="ns-ready">READY</span>
        )}
      </div>
      <p className={`ns-last${last ? (last.correct ? ' is-ok' : ' is-bad') : ''}`} aria-live="polite" key={`last-${last?.key ?? 0}`}>
        {last ? (
          last.correct ? (
            <>
              ✓ {last.puzzle.answer}: {last.puzzle.rule}
            </>
          ) : (
            <>
              ✗ {last.given} → it was <strong>{last.puzzle.answer}</strong>: {last.puzzle.rule}
            </>
          )
        ) : started ? (
          'What comes next?'
        ) : (
          'Find the next number in each pattern.'
        )}
        {last && <span className="ns-kind">{KIND_LABEL[last.puzzle.kind]}</span>}
      </p>
      <div className="ns-keypad" role="group" aria-label="Keypad">
        {KEYS.map((k, i) => (
          <Key key={k} id={k} index={i} onKey={onKey} />
        ))}
      </div>
    </div>
  );
}
