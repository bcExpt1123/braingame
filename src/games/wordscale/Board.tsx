import { Fragment, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { accuracy, summarize, type PuzzleRecord, type WordScaleState } from './engine';

export type Phase = 'show' | 'feedback' | 'done';

interface Props {
  state: WordScaleState;
  phase: Phase;
  started: boolean;
  paused: boolean;
  won: boolean;
  /** 1 → 0 while the puzzle is up (ignored with no time limit). */
  timeLeft: number;
  last: PuzzleRecord | null;
  onPlace: (index: number) => void;
  onUnplace: (slot: number) => void;
}

function tapHandlers(run: () => void) {
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      run();
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        run();
      }
    },
  };
}

export function Board({ state, phase, started, paused, won, timeLeft, last, onPlace, onUnplace }: Props) {
  const n = state.records.length;
  const total = state.puzzles.length;
  const shown = phase === 'show' ? n : n - 1;
  const p = state.puzzles[Math.max(0, Math.min(shown, total - 1))];
  const visible = started && !paused;
  const playing = visible && !won && phase === 'show';
  const fb = phase !== 'show' && last;
  const timed = state.limitMs > 0;
  const slots = p.order.map((_, i) => (fb ? last.given[i] : i < state.placed.length ? p.pool[state.placed[i]] : null));
  const s = won ? summarize(state) : null;
  return (
    <div className={`ws-board${won ? ' is-won' : ''}`}>
      <div className="qm-top">
        <span className="qm-chip">
          Puzzle {Math.min(phase === 'show' ? n + 1 : n, total)}/{total}
        </span>
        <span className="qm-chip">{state.records.reduce((a, r) => a + r.points, 0)} points</span>
        {timed && <span className="qm-chip qm-clock">{phase === 'show' && started && !won ? `${Math.ceil((timeLeft * state.limitMs) / 1000)} s` : '—'}</span>}
      </div>
      {timed && (
        <div className="qm-timebar" aria-hidden>
          <span style={{ '--p': phase === 'show' ? Math.max(0, timeLeft) : 0 } as CSSProperties} />
        </div>
      )}
      <div className={`ws-card${fb ? (last.perfect ? ' is-right' : ' is-wrong') : ''}`}>
        <p className="ws-prompt" key={shown}>
          {visible ? (
            <>
              Order by <strong>{p.scale.topic}</strong>: {p.scale.low} → {p.scale.high}
            </>
          ) : paused ? (
            'Paused'
          ) : (
            'Put the words in order, from least to most.'
          )}
        </p>
        <div className="ws-slots" role="group" aria-label="Your order">
          {slots.map((w, i) => {
            const mark = fb ? (w === p.order[i] ? ' is-right' : ' is-wrong') : '';
            return (
              <Fragment key={i}>
                {i > 0 && (
                  <span className="ws-arrow" aria-hidden>
                    →
                  </span>
                )}
                <button
                  type="button"
                  className={`ws-slot${w ? ' is-filled' : ''}${mark}`}
                  style={{ '--i': i } as CSSProperties}
                  disabled={!playing || !w}
                  aria-label={w ? `Place ${i + 1}: ${w} (tap to take back)` : `Place ${i + 1}: empty`}
                  {...tapHandlers(() => onUnplace(i))}
                >
                  <span key={`${shown}-${w ?? ''}`}>{visible && w ? w : ' '}</span>
                </button>
              </Fragment>
            );
          })}
        </div>
        <p className="ws-answer small" aria-live="polite">
          {fb && !last.perfect ? `Right order: ${last.order.join(' → ')}` : fb ? `✓ Perfect · +${last.points}` : ' '}
        </p>
      </div>
      <div className="ws-pool" role="group" aria-label="Words">
        {p.pool.map((w, i) => {
          const used = phase === 'show' ? state.placed.includes(i) : true;
          return (
            <button key={i} type="button" className={`ws-word${used ? ' is-used' : ''}`} disabled={!playing || used} aria-label={visible ? `${w} (key ${i + 1})` : `Word ${i + 1}`} {...tapHandlers(() => onPlace(i))}>
              <span className="ws-key" aria-hidden>
                {i + 1}
              </span>
              <span key={shown}>{visible ? w : '…'}</span>
            </button>
          );
        })}
      </div>
      <p className={`ws-last small${last ? (last.perfect ? ' is-correct' : ' is-wrong') : ''}`}>
        {s
          ? `${s.perfect} of ${s.puzzles} perfect · ${accuracy(s)}% of words in place`
          : last
            ? `${last.timedOut ? '⏱ Time · ' : ''}${last.rightPlaces}/${last.order.length} in place · +${last.points}`
            : ' '}
      </p>
      <div className="ws-strip" aria-hidden>
        {state.records.map((r, i) => (
          <span key={i} className={r.perfect ? 'is-correct' : r.rightPlaces > 0 ? 'is-part' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
