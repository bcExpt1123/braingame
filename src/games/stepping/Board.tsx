import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { expectedOrder, landingNumbers, stoneSize, summarize, POND_ASPECT, type PathRecord, type SteppingState } from './engine';

export type Phase = 'lead' | 'show' | 'input' | 'feedback' | 'done';

/** The hopper during playback: its spot (pond fractions), how high it is (0 on a stone, 1 at the top of a hop) and the landing it last touched. */
export interface Hopper {
  x: number;
  y: number;
  lift: number;
  landing: number;
}

/** Last stone tapped, with a key so the same stone can flash twice in a row. */
export interface TapFlash {
  stone: number;
  kind: 'ok' | 'bad';
  key: number;
}

interface Props {
  state: SteppingState;
  phase: Phase;
  hopper: Hopper | null;
  flash: TapFlash | null;
  /** The path that just ended, during feedback. */
  feedback: PathRecord | null;
  pathNumber: number;
  /** False before Start. */
  started: boolean;
  won: boolean;
  onPick: (stone: number) => void;
}

/** A slightly different outline and tilt per stone so the pond doesn't look like a grid of dots. */
const SHAPES = ['48% 52% 45% 55% / 55% 45% 55% 45%', '55% 45% 52% 48% / 45% 55% 45% 55%', '50% 50% 42% 58% / 52% 48% 52% 48%', '45% 55% 55% 45% / 50% 50% 50% 50%'];

function statusText({ state, phase, feedback, started, won }: Props): string {
  if (won) {
    const s = summarize(state.records);
    return `Done! ${s.completed} of ${s.paths} paths · longest ${s.longest} hops`;
  }
  if (!started) return 'Press Start';
  switch (phase) {
    case 'lead':
      return `Watch the hopper… ${state.length} hops`;
    case 'show':
      return 'Watch the hopper…';
    case 'input':
      return state.order === 'reverse' ? 'Your turn: from the last stone back to the first' : 'Your turn: retrace the path';
    case 'feedback':
      if (!feedback) return '';
      if (feedback.correct) return state.over ? '✓ Retraced!' : `✓ Retraced! Next: ${state.length} hops`;
      return state.over ? '✗ Not quite' : `✗ Not quite · next: ${state.length} hops`;
    default:
      return '';
  }
}

export function Board(props: Props) {
  const { state, phase, hopper, flash, feedback, pathNumber, started, won, onPick } = props;
  const showing = phase === 'feedback' && feedback != null;
  const stones = showing ? feedback.stones : state.stones;
  const size = stoneSize(state.stoneCount);
  const locked = !started || won || phase !== 'input';
  const wrong = showing && !feedback.correct;

  // After a path, number its landings on the stones (in tapping order); after a mistake, mark the stone that was due.
  const order = showing ? expectedOrder({ path: feedback.path, order: state.order }) : [];
  const numbers = showing ? landingNumbers(order) : new Map<number, number[]>();
  const due = wrong ? order[feedback.entered.length - 1] : null;
  const wrongStone = wrong ? feedback.entered[feedback.entered.length - 1] : null;

  const len = showing ? feedback.length : state.length;
  const filled = showing ? feedback.entered.length : phase === 'input' ? state.input.length : 0;
  const landedStone = phase === 'show' && hopper && hopper.lift === 0 ? state.path[hopper.landing] : null;
  // Pond key: one per path, so each new set of stones is dealt in.
  const pondKey = showing || phase === 'done' ? state.records.length - 1 : state.records.length;

  const handlers = (i: number) => ({
    onPointerDown: (e: PointerEvent) => {
      e.preventDefault();
      if (!locked) onPick(i);
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!locked) onPick(i);
      }
    },
  });

  return (
    <div className={`ss-board${won ? ' is-won' : ''}${locked ? ' is-locked' : ''}`}>
      <div className="ss-top">
        <span className="qm-chip">
          Path {pathNumber}/{state.totalPaths}
        </span>
        <span className="qm-chip">{len} hops</span>
      </div>
      <p className={`ss-status${showing ? (feedback.correct ? ' is-ok' : ' is-bad') : ''}`} aria-live="polite">
        {statusText(props)}
      </p>
      <div className="ss-dots" aria-hidden>
        {Array.from({ length: won ? 0 : len }, (_, i) => (
          <span
            key={i}
            className={`${i < filled ? 'is-filled' : ''}${phase === 'show' && hopper?.landing === i ? ' is-now' : ''}${wrong && i === filled - 1 ? ' is-bad' : ''}`}
          />
        ))}
      </div>
      <div
        key={pondKey}
        className={`ss-pond${wrong ? ' is-wrong' : ''}${showing && feedback.correct ? ' is-right' : ''}${started ? '' : ' is-idle'}${!started || phase === 'lead' ? ' is-dealing' : ''}`}
        style={{ '--stone': `${size * 100}%`, aspectRatio: `${POND_ASPECT}` } as CSSProperties}
        role="group"
        aria-label="Pond"
      >
        {stones.map((st, i) => {
          const nums = numbers.get(i);
          const cls = ['ss-stone'];
          if (flash?.stone === i && (phase === 'input' || phase === 'feedback')) cls.push(`tap-${flash.kind}`);
          if (landedStone === i) cls.push('is-landed');
          if (showing && feedback.correct && nums) cls.push('is-good');
          if (due === i) cls.push('is-answer');
          if (wrongStone === i && due !== i) cls.push('is-miss');
          return (
            <button
              key={flash?.stone === i ? `${i}-${flash.key}` : i}
              type="button"
              className={cls.join(' ')}
              style={{ left: `${st.x * 100}%`, top: `${st.y * 100}%`, borderRadius: SHAPES[i % SHAPES.length], '--i': i, '--rot': `${(i * 47) % 40 - 20}deg` } as CSSProperties}
              aria-label={`Stone ${i + 1}${nums ? `, landing ${nums.join(' and ')}` : ''}`}
              aria-disabled={locked}
              {...handlers(i)}
            >
              {landedStone === i && <span key={hopper?.landing} className="ss-ripple" aria-hidden />}
              {nums && wrong && <span className="ss-num">{nums.join('·')}</span>}
            </button>
          );
        })}
        {phase === 'show' && hopper && (
          <span className="ss-hopper" style={{ left: `${hopper.x * 100}%`, top: `${hopper.y * 100}%`, '--lift': hopper.lift } as CSSProperties} aria-hidden>
            <span className="ss-shadow" />
            <span className="ss-body">
              <span className="ss-eye" />
              <span className="ss-eye" />
            </span>
          </span>
        )}
        {won && (
          <span className="ss-done">
            <strong>Done!</strong>
          </span>
        )}
      </div>
      <p className="ss-hint muted small">Taps are ignored while the hopper is still jumping. Pause freezes it mid-hop.</p>
    </div>
  );
}
