import type { CSSProperties } from 'react';
import { itemName, summarize, type HoldTargetState, type Item, type TrialResult } from './engine';
import { ItemShape } from './Shape';

export type Phase = 'idle' | 'intro' | 'run' | 'done';

export interface Flash {
  kind: TrialResult;
  key: number;
}

const FLASH_TEXT: Record<TrialResult, string> = {
  hit: '',
  miss: 'Missed a press',
  held: 'Held back ✓',
  slip: 'That was the target!',
};

interface Props {
  state: HoldTargetState;
  phase: Phase;
  /** The image on screen, or null in the blank part of a trial. */
  item: Item | null;
  flash: Flash | null;
  onPress: () => void;
}

export function Board({ state, phase, item, flash, onPress }: Props) {
  const won = phase === 'done';
  const s = won ? summarize(state) : null;
  const answered = state.responses.length;
  return (
    <div className={`ht-board${won ? ' is-won' : ''}`}>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': answered / state.trials.length } as CSSProperties} />
      </div>
      <button
        type="button"
        className="ht-stage"
        disabled={phase !== 'run'}
        aria-label="Press (Space or J)"
        onPointerDown={(e) => {
          e.preventDefault();
          onPress();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onPress();
          }
        }}
      >
        <span className={`ht-inner${flash && !won ? ` flash-${flash.kind}` : ''}`} key={flash?.key ?? 0}>
          {phase === 'idle' ? (
            <span className="ht-ready">READY</span>
          ) : phase === 'intro' ? (
            <span className="ht-intro">
              <span className="ht-intro-label">Hold back on this one</span>
              <ItemShape item={state.target} className="ht-item ht-target" />
              <span className="muted small">Press for everything else</span>
            </span>
          ) : won && s ? (
            <span className="ht-done">
              <strong>Done!</strong>
              <span className="ht-done-target">
                <ItemShape item={state.target} className="ht-mini" /> held back {s.held} of {s.held + s.slips}
              </span>
              <span className="muted small">
                pressed {s.hitRate}% of the others{s.hits ? ` · median ${s.medianRtMs} ms` : ''}
              </span>
            </span>
          ) : item ? (
            <ItemShape key={answered} item={item} className="ht-item" />
          ) : (
            <span className="ht-fix" />
          )}
          {flash && !won && FLASH_TEXT[flash.kind] && <span className={`ht-feedback is-${flash.kind}`}>{FLASH_TEXT[flash.kind]}</span>}
        </span>
      </button>
      <div className="ht-strip" aria-hidden>
        {state.trials.map((_, i) => (
          <span key={i} className={state.responses[i] ? `is-${state.responses[i].result}` : undefined} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
      <p className="muted small ht-hint">{won ? `The target was the ${itemName(state.target)}.` : 'Press Space or J, or tap the board, for every image except the target.'}</p>
    </div>
  );
}
