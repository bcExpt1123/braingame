import type { CSSProperties } from 'react';
import { ballAt, REST_Y, slotX, type JugglePlan, type JuggleSummary, type RoundResult } from './engine';
import { ROUNDS, type RecallOrder } from './settings';

export type Phase = 'show' | 'juggle' | 'recall' | 'reveal';

interface Props {
  numbers: number[];
  plan: JugglePlan;
  phase: Phase;
  /** ms into the juggle (only read while juggling). */
  juggleT: number;
  /** 1 → 0 through the show and juggle phases. */
  phaseLeft: number;
  entry: number[];
  /** The round just scored, during the reveal. */
  last: RoundResult | null;
  round: number;
  order: RecallOrder;
  started: boolean;
  paused: boolean;
  won: boolean;
  /** With reduced motion on, balls fade from slot to slot instead of flying. */
  reducedMotion: boolean;
  summary: JuggleSummary | null;
  onDigit: (d: number) => void;
  onBack: () => void;
  onSubmit: () => void;
}

const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 'back', 0, 'enter'] as const;

function prompt(phase: Phase, order: RecallOrder, n: number, last: RoundResult | null): string {
  switch (phase) {
    case 'show':
      return `Remember the ${n} numbers, left to right`;
    case 'juggle':
      return 'Hold the order in mind…';
    case 'recall':
      return order === 'reverse' ? 'Type them backwards: right to left' : 'Type them in order: left to right';
    case 'reveal':
      return last ? (last.perfect ? `All ${n} right!` : `${last.correct} of ${n} in place`) : '';
  }
}

/** Where ball i is drawn and how visible it is, for the phase. */
function placeOf(i: number, props: Props): { x: number; y: number; opacity: number; flying: boolean } {
  const { plan, phase, juggleT, reducedMotion, started } = props;
  if (!started || phase === 'show') return { x: slotX(i, plan.balls), y: REST_Y, opacity: 1, flying: false };
  if (phase === 'juggle') {
    const p = ballAt(plan, i, juggleT);
    if (!p.flight) return { x: p.x, y: p.y, opacity: 1, flying: false };
    if (reducedMotion) {
      // No flight: fade out of the old slot and into the new one.
      const slot = p.progress < 0.5 ? p.flight.from : p.flight.to;
      return { x: slotX(slot, plan.balls), y: REST_Y, opacity: Math.abs(1 - 2 * p.progress), flying: true };
    }
    return { x: p.x, y: p.y, opacity: 1, flying: true };
  }
  // Blank in their new places while you answer; back in the order they were shown for the answer.
  const slot = phase === 'recall' && !props.won ? plan.finalSlots[i] : i;
  return { x: slotX(slot, plan.balls), y: REST_Y, opacity: 1, flying: false };
}

export function Board(props: Props) {
  const { numbers, phase, phaseLeft, entry, last, round, order, started, paused, won, summary, onDigit, onBack, onSubmit } = props;
  const n = numbers.length;
  const playing = started && !won;
  const showNumbers = !started || phase === 'show' || phase === 'juggle' || phase === 'reveal' || won;
  const canType = playing && phase === 'recall' && !paused;
  return (
    <div className={`jg-board${won ? ' is-won' : ''}`}>
      <div className="jg-top">
        <span className="jg-chip">
          Round {Math.max(1, round)}/{ROUNDS}
        </span>
        <span className="jg-prompt" aria-live="polite">
          {won && summary ? `Done! ${summary.correct} of ${summary.total} in place` : playing ? prompt(phase, order, n, last) : 'Press Start'}
        </span>
      </div>
      <div className="jg-bar" aria-hidden>
        <span style={{ '--p': playing && (phase === 'show' || phase === 'juggle') ? phaseLeft : 0 } as CSSProperties} />
      </div>
      <div className={`jg-stage phase-${playing ? phase : 'idle'}`} style={{ '--n': n } as CSSProperties} role="img" aria-label={showNumbers && (phase === 'show' || !started) ? `Balls showing ${numbers.join(', ')}` : 'Balls'}>
        {numbers.map((num, i) => {
          const at = placeOf(i, props);
          return (
            <span
              key={i}
              className={`jg-ball${at.flying ? ' is-flying' : ''}`}
              style={{ left: `${at.x * 100}%`, top: `${at.y * 100}%`, opacity: at.opacity, '--i': i } as CSSProperties}
              aria-hidden
            >
              {showNumbers ? num : '?'}
            </span>
          );
        })}
        {phase === 'show' && playing && (
          <div className="jg-places" aria-hidden>
            {numbers.map((_, i) => (
              <span key={i} style={{ left: `${slotX(i, n) * 100}%` }}>
                {order === 'reverse' ? n - i : i + 1}
              </span>
            ))}
          </div>
        )}
        {won && summary && (
          <span className="jg-done">
            <strong>Done!</strong>
            <span className="muted small">
              {summary.perfect} perfect of {summary.rounds} · {summary.accuracy}% in place
            </span>
          </span>
        )}
      </div>
      <div className="jg-answer" role="group" aria-label="Your answer">
        {Array.from({ length: n }, (_, i) => {
          const shown = phase === 'reveal' && last ? last.answer[i] : entry[i];
          const right = phase === 'reveal' && last ? last.answer[i] === last.expected[i] : null;
          const cls = ['jg-slot'];
          if (canType && i === entry.length) cls.push('is-next');
          if (right === true) cls.push('is-right');
          if (right === false) cls.push('is-wrong');
          return (
            <span key={i} className={cls.join(' ')} style={{ '--i': i } as CSSProperties} aria-label={`Place ${i + 1}: ${shown ?? 'empty'}${right === false && last ? `, should be ${last.expected[i]}` : right ? ', right' : ''}`}>
              {shown ?? ''}
              {right === false && last && <small>{last.expected[i]}</small>}
            </span>
          );
        })}
      </div>
      <div className="jg-keypad" role="group" aria-label="Keypad">
        {KEYS.map((k, i) => {
          if (k === 'back') {
            return (
              <button key={k} type="button" className="jg-key jg-key-back" style={{ '--i': i } as CSSProperties} disabled={!canType || entry.length === 0} aria-label="Delete" onClick={onBack}>
                ⌫
              </button>
            );
          }
          if (k === 'enter') {
            return (
              <button key={k} type="button" className="jg-key jg-key-enter" style={{ '--i': i } as CSSProperties} disabled={!canType || entry.length < n} aria-label="Done" onClick={onSubmit}>
                ✓
              </button>
            );
          }
          return (
            <button key={k} type="button" className="jg-key" style={{ '--i': i } as CSSProperties} disabled={!canType || entry.length >= n} onClick={() => onDigit(k)}>
              {k}
            </button>
          );
        })}
      </div>
      <p className="jg-hint muted small">Number keys to type, Backspace to delete, Enter when done. Pause freezes the balls where they are.</p>
    </div>
  );
}
