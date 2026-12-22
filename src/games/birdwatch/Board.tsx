import type { CSSProperties } from 'react';
import { BirdShape } from './BirdShape';
import { CELL, COLS, FEATURE_TEXT, ROWS, type BirdWatchState, type Trial, type TrialRecord } from './engine';

export type Phase = 'idle' | 'hold' | 'ready' | 'flash' | 'mask' | 'pick' | 'feedback' | 'done';

interface Props {
  state: BirdWatchState;
  phase: Phase;
  last: TrialRecord | null;
  /** The trial just answered, shown during feedback and at the end. */
  shown: Trial | null;
  timeLeft: number;
  onPick: (cell: number) => void;
}

const W = COLS * CELL;
const H = ROWS * CELL;
/** Margin around the grid so birds nudged to an edge stay inside the field. */
const PAD = 26;

/** Scribbles that cover where each bird was, so the flash leaves no afterimage. */
function Mask({ x, y, seed }: { x: number; y: number; seed: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(seed * 47) % 360})`} className="bw-mask">
      <ellipse rx={30} ry={14} />
      <ellipse rx={12} ry={26} transform="rotate(35)" />
      <circle cx={16} cy={-8} r={9} />
    </g>
  );
}

export function Board({ state, phase, last, shown, timeLeft, onPick }: Props) {
  const won = phase === 'done';
  // During feedback the trial shown is the one just answered; the state already holds the next one.
  const trial = phase === 'feedback' || won ? null : state.trial;
  const answered = state.records.length;
  const fb = phase === 'feedback' || won ? shown : null;
  return (
    <div className={`bw-board${won ? ' is-won' : ''}`}>
      <div className="qm-top">
        <span className="qm-chip">Trial {Math.min(answered + (phase === 'feedback' || won ? 0 : 1), state.settings.trials)}/{state.settings.trials}</span>
        <span className="qm-chip">Flash {phase === 'feedback' || won ? (last?.flashMs ?? state.flashMs) : state.trial.flashMs} ms</span>
      </div>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': phase === 'pick' ? timeLeft : 0 } as CSSProperties} />
      </div>
      <svg className="bw-field" viewBox={`${-PAD} ${-PAD} ${W + 2 * PAD} ${H + 2 * PAD}`} role="group" aria-label="Field">
        <rect className="bw-sky" x={-PAD} y={-PAD} width={W + 2 * PAD} height={H + 2 * PAD} rx={18} />
        {(phase === 'idle' || phase === 'hold' || phase === 'ready') && (
          <g className="bw-fix">
            <line x1={W / 2 - 12} y1={H / 2} x2={W / 2 + 12} y2={H / 2} />
            <line x1={W / 2} y1={H / 2 - 12} x2={W / 2} y2={H / 2 + 12} />
          </g>
        )}
        {phase === 'flash' && trial && trial.birds.map((b) => <BirdShape key={b.cell} look={b.look} x={b.x} y={b.y} />)}
        {phase === 'mask' && trial && trial.birds.map((b) => <Mask key={b.cell} x={b.x} y={b.y} seed={b.cell} />)}
        {phase === 'pick' &&
          trial &&
          trial.birds.map((b) => (
            <g
              key={b.cell}
              className="bw-spot"
              role="button"
              tabIndex={0}
              aria-label={`Spot ${b.cell + 1}`}
              transform={`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)})`}
              onPointerDown={(e) => {
                e.preventDefault();
                onPick(b.cell);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onPick(b.cell);
                }
              }}
            >
              <circle r={34} className="bw-hit" />
              <circle r={22} className="bw-dot" />
            </g>
          ))}
        {fb &&
          fb.birds.map((b, i) => (
            <g key={b.cell} className={b.odd ? 'bw-odd' : 'bw-same'} style={{ '--i': i } as CSSProperties}>
              {b.odd && <circle cx={b.x} cy={b.y} r={44} className={`bw-ring${last?.correct || won ? ' is-right' : ''}`} />}
              {!b.odd && last && !last.correct && last.given === b.cell && !won && <circle cx={b.x} cy={b.y} r={40} className="bw-ring is-wrong" />}
              <BirdShape look={b.look} x={b.x} y={b.y} />
            </g>
          ))}
      </svg>
      <p className={`bw-status${phase === 'feedback' && last ? (last.correct ? ' is-right' : ' is-wrong') : ''}`} aria-live="polite">
        {phase === 'idle'
          ? 'Watch the middle. A flock flashes; one bird is different. Tap where it was.'
          : phase === 'pick'
            ? 'Where was the odd bird?'
            : phase === 'feedback' && last && fb
              ? last.correct
                ? `✓ Spotted · +${last.points}`
                : `${last.given == null ? '⏱ Time ran out' : '✗ Not there'} · the odd bird had ${FEATURE_TEXT[fb.feature]}`
              : won
                ? `Done! ${state.records.filter((r) => r.correct).length} of ${state.records.length} spotted · flash ended at ${state.flashMs} ms`
                : 'Watch…'}
      </p>
      <div className="bw-strip" aria-hidden>
        {Array.from({ length: state.settings.trials }, (_, i) => (
          <span key={i} className={state.records[i] ? (state.records[i].correct ? 'is-right' : 'is-wrong') : undefined} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
