import { memo, type CSSProperties } from 'react';
import { Picture } from './Art';
import { currentTrial, isDone, type LeftRightState, type Side } from './engine';
import { SHAPES } from './settings';

/** Feedback for the last answer, with a key so the same button can flash twice in a row. */
export interface Flash {
  picked: Side;
  kind: 'hit' | 'miss';
  key: number;
}

interface Props {
  state: LeftRightState;
  /** False before Start: the first picture stays hidden so it can't be studied early. */
  started: boolean;
  flash: Flash | null;
  onPick: (side: Side) => void;
}

const CHOICES: { id: Side; label: string; keys: string; icon: string }[] = [
  { id: 'left', label: 'Left', keys: '←', icon: '◀' },
  { id: 'right', label: 'Right', keys: '→', icon: '▶' },
];

const ChoiceButton = memo(function ChoiceButton({
  choice, index, flash, onPick,
}: { choice: (typeof CHOICES)[number]; index: number; flash?: 'hit' | 'miss'; onPick: (s: Side) => void }) {
  return (
    <button
      type="button"
      className={`lr-btn${flash ? ` flash-${flash}` : ''}`}
      style={{ '--i': index } as CSSProperties}
      aria-label={`${choice.label} (key ${choice.keys})`}
      onPointerDown={(e) => {
        // Pointer-down feels faster than click for a reaction-time game.
        e.preventDefault();
        onPick(choice.id);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPick(choice.id);
        }
      }}
    >
      <span className="lr-btn-icon" aria-hidden>{choice.icon}</span>
      <span className="lr-btn-label">{choice.label}</span>
      <kbd aria-hidden>{choice.keys}</kbd>
    </button>
  );
});

export function Board({ state, started, flash, onPick }: Props) {
  const trial = currentTrial(state);
  const won = isDone(state);
  const answered = state.answers.length;
  const info = trial ? SHAPES.find((s) => s.id === trial.shape) : undefined;
  return (
    <div className={`lr-board${won ? ' is-won' : ''}`}>
      <div className="lr-progress" aria-hidden>
        <span style={{ '--p': answered / state.trials.length } as CSSProperties} />
      </div>
      <p className="lr-hint muted small">
        {started && info && !won ? (
          <>
            <strong>{info.name[0].toUpperCase() + info.name.slice(1)}</strong>: {info.question} <span className="lr-sub">({info.hint.toLowerCase()})</span>
          </>
        ) : (
          <>Is the picture a <strong>left</strong> or a <strong>right</strong> one? It may be turned.</>
        )}
      </p>
      <div
        className={`lr-stage${flash && !won ? ` flash-${flash.kind}` : ''}`}
        // A new key replays the stage flash even when two answers in a row have the same result.
        key={flash?.key ?? 0}
        aria-live="polite"
      >
        {won ? (
          <span className="lr-done">Done!</span>
        ) : started && trial ? (
          <Picture key={answered} shape={trial.shape} angle={trial.angle} left={trial.side === 'left'} label={`A ${info?.name ?? trial.shape}, turned`} />
        ) : (
          <span className="lr-ready">READY</span>
        )}
      </div>
      <div className="lr-answers" role="group" aria-label="Answer">
        {CHOICES.map((c, i) => (
          <ChoiceButton
            // A new key replays the flash animation on the same button.
            key={`${c.id}-${flash?.picked === c.id ? flash.key : 0}`}
            choice={c}
            index={i}
            flash={flash?.picked === c.id ? flash.kind : undefined}
            onPick={onPick}
          />
        ))}
      </div>
    </div>
  );
}
