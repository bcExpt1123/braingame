import { memo, type CSSProperties } from 'react';
import { currentTrial, isDone, type Cell, type Choice, type RotationState } from './engine';

/** Feedback for the last answer, with a key so the same button can flash twice in a row. */
export interface Flash {
  picked: Choice;
  kind: 'hit' | 'miss';
  key: number;
}

interface Props {
  state: RotationState;
  /** False before Start: the first pair stays hidden so it can't be studied early. */
  started: boolean;
  flash: Flash | null;
  onPick: (choice: Choice) => void;
}

const CHOICES: { id: Choice; label: string; keys: string; icon: string }[] = [
  { id: 'same', label: 'Same', keys: '← or 1', icon: '⟳' },
  { id: 'mirror', label: 'Mirror', keys: '→ or 2', icon: '⇋' },
];

/**
 * One shape drawn as SVG squares around its center, turned by `angle` degrees and flipped left–right
 * when `mirrored`. The view box fits any rotation, so both shapes are drawn at the same scale.
 */
export function Shape({ cells, angle, mirrored, label }: { cells: readonly Cell[]; angle: number; mirrored: boolean; label: string }) {
  const cx = cells.reduce((s, c) => s + c[0], 0) / cells.length + 0.5;
  const cy = cells.reduce((s, c) => s + c[1], 0) / cells.length + 0.5;
  // Farthest square corner from the center bounds the shape at every angle.
  let r = 0;
  for (const [x, y] of cells) {
    for (const [px, py] of [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]) r = Math.max(r, Math.hypot(px - cx, py - cy));
  }
  const pad = r + 0.25;
  return (
    <svg className="rot-shape" viewBox={`${-pad} ${-pad} ${pad * 2} ${pad * 2}`} role="img" aria-label={label}>
      <g transform={`rotate(${angle})${mirrored ? ' scale(-1 1)' : ''}`}>
        {cells.map(([x, y]) => (
          <rect key={`${x},${y}`} className="rot-cell" x={x - cx + 0.04} y={y - cy + 0.04} width={0.92} height={0.92} rx={0.12} />
        ))}
      </g>
    </svg>
  );
}

const ChoiceButton = memo(function ChoiceButton({
  choice, index, flash, onPick,
}: { choice: (typeof CHOICES)[number]; index: number; flash?: 'hit' | 'miss'; onPick: (c: Choice) => void }) {
  return (
    <button
      type="button"
      className={`rot-btn${flash ? ` flash-${flash}` : ''}`}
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
      <span className="rot-btn-icon" aria-hidden>{choice.icon}</span>
      <span className="rot-btn-label">{choice.label}</span>
      <kbd aria-hidden>{choice.keys}</kbd>
    </button>
  );
});

export function Board({ state, started, flash, onPick }: Props) {
  const trial = currentTrial(state);
  const won = isDone(state);
  const answered = state.answers.length;
  return (
    <div className={`rot-board${won ? ' is-won' : ''}`}>
      <div className="rot-progress" aria-hidden>
        <span style={{ '--p': answered / state.trials.length } as CSSProperties} />
      </div>
      <p className="rot-hint muted small">
        Is the right shape the left one <strong>turned</strong>, or its <strong>mirror image</strong>?
      </p>
      <div
        className={`rot-stage${flash && !won ? ` flash-${flash.kind}` : ''}`}
        // A new key replays the stage flash even when two answers in a row have the same result.
        key={flash?.key ?? 0}
        aria-live="polite"
      >
        {won ? (
          <span className="rot-done">Done!</span>
        ) : started && trial ? (
          <div className="rot-pair" key={answered}>
            <Shape cells={trial.cells} angle={trial.baseAngle} mirrored={false} label="Left shape" />
            <span className="rot-divider" aria-hidden />
            <Shape cells={trial.cells} angle={trial.baseAngle + trial.angle} mirrored={trial.mirrored} label="Right shape" />
          </div>
        ) : (
          <span className="rot-ready">READY</span>
        )}
      </div>
      <div className="rot-answers" role="group" aria-label="Answer">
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
