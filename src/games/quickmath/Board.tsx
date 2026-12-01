import { memo, type CSSProperties } from 'react';
import { OP_SYMBOL, type Problem } from './engine';

/** Feedback for the last submission, with a key so the same result can flash twice in a row. */
export interface Flash {
  kind: 'hit' | 'miss';
  key: number;
}

export type KeyId = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'back' | 'enter';

/** Keypad layout, row by row (phone style). */
const KEYS: KeyId[][] = [
  ['7', '8', '9'],
  ['4', '5', '6'],
  ['1', '2', '3'],
  ['back', '0', 'enter'],
];

interface Props {
  problem: Problem;
  entry: string;
  /** Share of the round still left, 0–1. */
  timeLeft: number;
  secondsLeft: number;
  level: number;
  streak: number;
  /** False before Start: the first problem stays hidden. */
  started: boolean;
  won: boolean;
  correct: number;
  flash: Flash | null;
  onKey: (key: KeyId) => void;
}

const Key = memo(function Key({ id, index, onKey }: { id: KeyId; index: number; onKey: (k: KeyId) => void }) {
  const label = id === 'back' ? '⌫' : id === 'enter' ? '↵' : id;
  const name = id === 'back' ? 'Delete' : id === 'enter' ? 'Submit' : id;
  return (
    <button
      type="button"
      className={`qm-key${id === 'enter' ? ' qm-key-enter' : id === 'back' ? ' qm-key-back' : ''}`}
      style={{ '--i': index } as CSSProperties}
      aria-label={name}
      onPointerDown={(e) => {
        // Pointer-down feels faster than click, and keeps focus (and the phone keyboard) away.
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

function ProblemView({ problem, entry }: { problem: Problem; entry: string }) {
  const part = (k: 'a' | 'b' | 'c') =>
    problem.hidden === k ? (
      <span className={`qm-slot${entry ? '' : ' is-empty'}`}>{entry || '?'}</span>
    ) : (
      <span>{problem[k]}</span>
    );
  return (
    <span className="qm-problem">
      {part('a')} <span className="qm-op">{OP_SYMBOL[problem.op]}</span> {part('b')} <span className="qm-op">=</span> {part('c')}
    </span>
  );
}

export function Board({ problem, entry, timeLeft, secondsLeft, level, streak, started, won, correct, flash, onKey }: Props) {
  return (
    <div className={`qm-board${won ? ' is-won' : ''}${!won && started && secondsLeft <= 10 ? ' is-low' : ''}`}>
      <div className="qm-top">
        <span className="qm-chip">Level {level}</span>
        <span className={`qm-chip${streak >= 3 ? ' is-hot' : ''}`} key={streak >= 3 ? streak : 0}>
          {streak >= 3 ? `🔥 ${streak} in a row` : `Streak ${streak}`}
        </span>
        <span className="qm-chip qm-clock" aria-label={`${secondsLeft} seconds left`}>{secondsLeft}s</span>
      </div>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': timeLeft } as CSSProperties} />
      </div>
      <div
        className={`qm-stage${flash && !won ? ` flash-${flash.kind}` : ''}`}
        // A new key replays the flash even when two answers in a row have the same result.
        key={flash?.key ?? 0}
        aria-live="polite"
      >
        {won ? (
          <span className="qm-done">
            Time! <small>{correct} correct</small>
          </span>
        ) : started ? (
          <ProblemView problem={problem} entry={entry} />
        ) : (
          <span className="qm-problem qm-ready">READY</span>
        )}
      </div>
      <div className="qm-keypad" role="group" aria-label="Keypad">
        {KEYS.flatMap((row, r) => row.map((id, c) => <Key key={id} id={id} index={r + c} onKey={onKey} />))}
      </div>
    </div>
  );
}
