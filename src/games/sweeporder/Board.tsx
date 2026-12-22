import type { CSSProperties, RefObject } from 'react';
import { patternName, type Round, type RoundResult, type SweepOrderSummary } from './engine';
import { RingTile } from './RingTile';

export type Phase = 'idle' | 'hold' | 'ready' | 'show' | 'answer' | 'feedback' | 'done';

interface Props {
  phase: Phase;
  round: Round;
  n: number;
  rounds: number;
  /** Index of the pattern being shown (it stays through the gap after it). */
  showing: number;
  /** Sequence indexes placed so far, in slot order. */
  order: number[];
  results: readonly RoundResult[];
  summary: SweepOrderSummary | null;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  onTile: (seqIndex: number) => void;
  onSlot: (slot: number) => void;
  onCheck: () => void;
  onNext: () => void;
}

export function Board({ phase, round, n, rounds, showing, order, results, summary, canvasRef, onTile, onSlot, onCheck, onNext }: Props) {
  const len = round.sequence.length;
  const won = phase === 'done';
  const answering = phase === 'answer';
  const fb = phase === 'feedback';
  const last = results[results.length - 1];
  const stage = phase === 'idle' || phase === 'hold' || phase === 'ready' || phase === 'show';
  let caption;
  if (phase === 'idle') caption = `Press Start: ${len} ring patterns will play one after another. Remember their order.`;
  else if (phase === 'hold') caption = 'Paused: a new sequence plays when you resume.';
  else if (phase === 'ready') caption = 'Watch…';
  else if (phase === 'show') caption = `Pattern ${Math.max(1, showing + 1)} of ${len}`;
  else if (answering) caption = order.length < len ? `Tap the patterns in the order you saw them (${order.length} / ${len}).` : 'Check your order, or tap a slot to take a pattern back.';
  else if (fb && last) caption = last.perfect ? <span className="so-ok">All {len} in order</span> : <span className="so-bad">{last.right} of {len} in the right place</span>;
  else if (won && summary)
    caption = (
      <span className="so-ok">
        {summary.placedRight} of {summary.placed} placed right · longest perfect sequence {summary.longest || '—'}
      </span>
    );

  return (
    <div className={`so-board${won ? ' is-won' : ''}`}>
      <div className="so-top">
        <span className="so-chip">Round {Math.min(n, rounds)} / {rounds}</span>
        <span className="so-chip">{len} patterns</span>
      </div>
      {stage && (
        <div className="so-stage">
          <div className="so-disc">
            <canvas ref={canvasRef} className="so-canvas" role="img" aria-label="Ring patterns" />
          </div>
          {phase === 'show' && (
            <div className="so-dots" aria-hidden>
              {round.sequence.map((_, i) => (
                <span key={i} className={i <= showing ? 'is-on' : ''} />
              ))}
            </div>
          )}
        </div>
      )}
      {(answering || fb || won) && (
        <>
          <div className="so-slots" role="group" aria-label="Your order">
            {Array.from({ length: len }, (_, i) => {
              const seq = order[i];
              const state = fb ? (seq === i ? ' is-right' : ' is-wrong') : '';
              return (
                <button
                  key={i}
                  type="button"
                  className={`so-slot${state}`}
                  disabled={!answering || seq == null}
                  aria-label={seq == null ? `Slot ${i + 1}, empty` : `Slot ${i + 1}: ${patternName(round.sequence[seq])}`}
                  onClick={() => onSlot(i)}
                >
                  <span className="so-slot-n">{i + 1}</span>
                  {seq != null ? <RingTile pattern={round.sequence[seq]} /> : <span className="so-empty" />}
                </button>
              );
            })}
          </div>
          {answering && (
            <div className="so-pool" role="group" aria-label="Patterns to place">
              {round.tiles.map((seq, k) =>
                order.includes(seq) ? (
                  <span key={seq} className="so-tile is-used" />
                ) : (
                  <button key={seq} type="button" className="so-tile" aria-label={`${patternName(round.sequence[seq])} (key ${k + 1})`} onClick={() => onTile(seq)}>
                    <RingTile pattern={round.sequence[seq]} />
                    <span className="so-key">{k + 1}</span>
                  </button>
                ),
              )}
            </div>
          )}
          {fb && last && !last.perfect && (
            <div className="so-truth">
              <span className="muted small">Shown order:</span>
              <div className="so-slots is-small">
                {round.sequence.map((p, i) => (
                  <span key={i} className="so-slot is-truth">
                    <span className="so-slot-n">{i + 1}</span>
                    <RingTile pattern={p} />
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}
      <p className="so-caption" aria-live="polite">{caption}</p>
      {answering && (
        <button type="button" className="btn primary" disabled={order.length < len} onClick={onCheck}>
          Check (Enter)
        </button>
      )}
      {fb && (
        <button type="button" className="btn primary" onClick={onNext}>
          {n >= rounds ? 'Finish' : 'Next round'} (Enter)
        </button>
      )}
      <div className="so-strip" aria-hidden>
        {results.map((r, i) => (
          <span key={i} className={r.perfect ? 'is-perfect' : r.right * 2 >= r.length ? 'is-some' : 'is-low'} style={{ '--i': i, '--h': `${6 + r.length * 2.5}px` } as CSSProperties} title={`${r.right}/${r.length}`} />
        ))}
      </div>
    </div>
  );
}
