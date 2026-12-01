import { memo, type CSSProperties } from 'react';
import { colorLabel, currentTrial, isDone, type ColorId, type StroopState } from './engine';

/** Feedback for the last answer, with a key so the same button can flash twice in a row. */
export interface Flash {
  picked: ColorId;
  kind: 'hit' | 'miss';
  key: number;
}

interface Props {
  state: StroopState;
  /** False before Start: the first word stays hidden so it can't be read early. */
  started: boolean;
  flash: Flash | null;
  onPick: (color: ColorId) => void;
}

const ColorButton = memo(function ColorButton({
  color, index, flash, onPick,
}: { color: ColorId; index: number; flash?: 'hit' | 'miss'; onPick: (c: ColorId) => void }) {
  return (
    <button
      type="button"
      className={`stroop-btn${flash ? ` flash-${flash}` : ''}`}
      data-ink={color}
      style={{ '--i': index } as CSSProperties}
      aria-label={`${colorLabel(color)} (key ${index + 1})`}
      onPointerDown={(e) => {
        // Pointer-down feels faster than click for a reaction-time game.
        e.preventDefault();
        onPick(color);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPick(color);
        }
      }}
    >
      <span className="stroop-swatch" aria-hidden />
      <span className="stroop-btn-label">{colorLabel(color)}</span>
      <kbd aria-hidden>{index + 1}</kbd>
    </button>
  );
});

export function Board({ state, started, flash, onPick }: Props) {
  const trial = currentTrial(state);
  const won = isDone(state);
  const answered = state.answers.length;
  return (
    <div className={`stroop-board${won ? ' is-won' : ''}`} style={{ '--n': state.palette.length } as CSSProperties}>
      <div className="stroop-progress" aria-hidden>
        <span style={{ '--p': answered / state.trials.length } as CSSProperties} />
      </div>
      <p className="stroop-hint muted small">Tap the color of the <strong>ink</strong>, not the word.</p>
      <div
        className={`stroop-stage${flash && !won ? ` flash-${flash.kind}` : ''}`}
        // A new key replays the stage flash even when two answers in a row have the same result.
        key={flash?.key ?? 0}
        aria-live="polite"
      >
        {won ? (
          <span className="stroop-done">Done!</span>
        ) : started && trial ? (
          <span className="stroop-word" data-ink={trial.ink} key={answered}>
            {colorLabel(trial.word).toUpperCase()}
          </span>
        ) : (
          <span className="stroop-word stroop-ready">READY</span>
        )}
      </div>
      <div className="stroop-answers" role="group" aria-label="Ink color">
        {state.palette.map((c, i) => (
          <ColorButton
            // A new key replays the flash animation on the same button.
            key={`${c}-${flash?.picked === c ? flash.key : 0}`}
            color={c}
            index={i}
            flash={flash?.picked === c ? flash.kind : undefined}
            onPick={onPick}
          />
        ))}
      </div>
    </div>
  );
}
