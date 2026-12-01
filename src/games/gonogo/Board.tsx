import type { CSSProperties } from 'react';
import { goStimulus, isDone, NOGO_SHAPES, summarize, type ColorId, type GoNoGoState, type ShapeId, type Trial, type TrialResult } from './engine';
import type { StimulusSet } from './settings';

/** Feedback for the last trial (or an early tap), with a key so the same kind can flash twice in a row. */
export interface Flash {
  kind: TrialResult | 'early';
  key: number;
}

interface Props {
  state: GoNoGoState;
  set: StimulusSet;
  /** False before Start. */
  started: boolean;
  won: boolean;
  /** The item on screen, or null during the gap. */
  item: Trial | null;
  flash: Flash | null;
  onTap: () => void;
}

const FLASH_TEXT: Record<Flash['kind'], string> = {
  hit: 'Hit',
  miss: 'Missed it',
  false_alarm: 'Should have held back',
  correct_rejection: 'Held back ✓',
  early: 'Too early',
};

const STAR = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 19 : 46;
  const a = (Math.PI / 5) * i - Math.PI / 2;
  return `${(50 + r * Math.cos(a)).toFixed(1)},${(52 + r * Math.sin(a)).toFixed(1)}`;
}).join(' ');

/** One stimulus drawn as SVG in a 100 × 100 box. */
export function Shape({ shape, color, className }: { shape: ShapeId; color: ColorId; className?: string }) {
  const body = {
    circle: <circle cx="50" cy="50" r="40" />,
    square: <rect x="14" y="14" width="72" height="72" rx="8" />,
    triangle: <polygon points="50,10 92,86 8,86" strokeLinejoin="round" />,
    diamond: <polygon points="50,6 92,50 50,94 8,50" />,
    star: <polygon points={STAR} strokeLinejoin="round" />,
  }[shape];
  return (
    <svg className={`gng-shape${className ? ` ${className}` : ''}`} data-color={color} data-shape={shape} viewBox="0 0 100 100" aria-hidden>
      {body}
    </svg>
  );
}

export function Board({ state, set, started, won, item, flash, onTap }: Props) {
  const target = goStimulus(set);
  const answered = state.responses.length;
  const done = isDone(state);
  const s = won ? summarize(state) : null;
  return (
    <div className={`gng-board${won ? ' is-won' : ''}`}>
      <div className="gng-progress" aria-hidden>
        <span style={{ '--p': answered / state.trials.length } as CSSProperties} />
      </div>
      <div className="gng-legend">
        <span className="gng-legend-go">
          Tap for <Shape {...target} className="gng-mini" />
        </span>
        <span className="gng-legend-nogo muted">
          hold back on{' '}
          {set === 'colors' ? (
            <Shape shape="circle" color="red" className="gng-mini" />
          ) : (
            NOGO_SHAPES.map((sh) => <Shape key={sh} shape={sh} color="accent" className="gng-mini" />)
          )}
        </span>
      </div>
      <button
        type="button"
        className="gng-stage"
        disabled={!started || done}
        aria-label="Tap (Space or J)"
        onPointerDown={(e) => {
          // Pointer-down: a reaction-time game can't wait for click.
          e.preventDefault();
          onTap();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onTap();
          }
        }}
      >
        <span
          className={`gng-inner${flash && !won ? ` flash-${flash.kind}` : ''}`}
          // A new key replays the flash even when two results in a row are the same kind; the button keeps focus.
          key={flash?.key ?? 0}
        >
          {won && s ? (
            <span className="gng-done">
              <strong>Done!</strong>
              <span className="muted small">
                held back {s.inhibition}% · hit {s.goAccuracy}%
              </span>
            </span>
          ) : !started ? (
            <span className="gng-ready">READY</span>
          ) : item ? (
            <Shape key={answered} shape={item.shape} color={item.color} className="gng-item" />
          ) : (
            <span className="gng-fix" />
          )}
          {flash && !won && <span className={`gng-feedback is-${flash.kind}`}>{FLASH_TEXT[flash.kind]}</span>}
        </span>
      </button>
      <div className="gng-strip" aria-hidden>
        {state.trials.map((_, i) => (
          <span key={i} className={state.responses[i] ? `is-${state.responses[i].result}` : undefined} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
      <p className="gng-hint muted small">Tap the board, or press Space or J.</p>
    </div>
  );
}
