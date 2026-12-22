import type { CSSProperties } from 'react';
import type { BeatSummary, Judgement, RoundResult } from './engine';

export type Phase = 'idle' | 'countin' | 'play' | 'turn' | 'result' | 'done';

export const PAD_COLORS = ['#4f6bed', '#e0573a', '#14a37f', '#d4a017'];
const PAD_NAMES = ['blue', 'red', 'green', 'yellow'];

interface Props {
  pads: number;
  phase: Phase;
  round: number;
  rounds: number;
  length: number;
  /** Pad lit right now (playing or tapped). */
  lit: number | null;
  litKey: number;
  /** Count-in beat on screen (1, 2), or 0. */
  beat: number;
  tapsSoFar: number;
  judgement: Judgement | null;
  results: readonly RoundResult[];
  summary: BeatSummary | null;
  noSound: boolean;
  onTap: (pad: number) => void;
}

/** Due notes on top, your taps below, on one time line. */
function Timeline({ j }: { j: Judgement }) {
  const end = Math.max(1, ...j.notes.map((n) => Math.max(n.t, n.tapT ?? 0)));
  const x = (t: number) => 4 + (t / end) * 92;
  return (
    <svg className="bk-timeline" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden>
      <line x1="2" y1="6" x2="98" y2="6" className="bk-tl-line" />
      <line x1="2" y1="18" x2="98" y2="18" className="bk-tl-line" />
      {j.notes.map((n, i) => (
        <g key={i}>
          {n.tapT != null && <line x1={x(n.t)} y1="6" x2={x(n.tapT)} y2="18" className={n.hit ? 'bk-tl-link is-hit' : 'bk-tl-link is-miss'} />}
          <rect x={x(n.t) - 1.2} y="3" width="2.4" height="6" rx="0.6" fill={PAD_COLORS[n.pad]} />
          {n.tapT != null && n.tapPad != null && (
            <rect x={x(n.tapT) - 1.2} y="15" width="2.4" height="6" rx="0.6" fill={PAD_COLORS[n.tapPad]} className={n.hit ? '' : 'is-miss'} />
          )}
        </g>
      ))}
    </svg>
  );
}

export function Board({ pads, phase, round, rounds, length, lit, litKey, beat, tapsSoFar, judgement, results, summary, noSound, onTap }: Props) {
  const won = phase === 'done';
  let caption;
  if (phase === 'idle') caption = <>Press <strong>Start</strong>, listen, then play the rhythm back.</>;
  else if (phase === 'countin') caption = <span className="bk-big">{beat > 0 ? `${3 - beat}…` : 'Listen'}</span>;
  else if (phase === 'play') caption = <span className="bk-big">Listen</span>;
  else if (phase === 'turn')
    caption = (
      <span className="bk-big is-turn">
        Your turn · {tapsSoFar} / {length}
      </span>
    );
  else if (phase === 'result' && judgement)
    caption = (
      <span className={judgement.hits === length ? 'bk-verdict is-good' : 'bk-verdict'}>
        {judgement.hits} / {length} hit{judgement.hits > 1 ? ` · ±${judgement.medianErrMs} ms` : ''} · +{judgement.points}
      </span>
    );
  else if (won && summary)
    caption = (
      <span className="bk-verdict is-good">
        {summary.hits} of {summary.notes} notes · {summary.perfect} perfect · ±{summary.medianErrMs} ms
      </span>
    );

  return (
    <div className={`bk-board${won ? ' is-won' : ''}`}>
      <div className="bk-top">
        <span className="bk-chip">
          Rhythm {Math.min(round, rounds)} / {rounds}
        </span>
        <span className="bk-chip">{length} notes</span>
      </div>
      {noSound && <p className="bk-note">No sound in this browser: follow the lights.</p>}
      <div className="bk-stage">
        <p className="bk-caption" aria-live="polite">
          {caption}
        </p>
        {phase === 'result' && judgement ? <Timeline j={judgement} /> : <div className="bk-timeline bk-placeholder" />}
      </div>
      <div className="bk-pads" style={{ '--n': pads } as CSSProperties} role="group" aria-label="Pads">
        {Array.from({ length: pads }, (_, p) => (
          <button
            key={p}
            type="button"
            className={`bk-pad${lit === p ? ' is-lit' : ''}`}
            style={{ '--c': PAD_COLORS[p] } as CSSProperties}
            disabled={phase !== 'turn'}
            aria-label={`${PAD_NAMES[p]} pad (key ${p + 1})`}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.preventDefault();
              onTap(p);
            }}
          >
            <span key={lit === p ? litKey : 0} className="bk-pad-face">
              {p + 1}
            </span>
          </button>
        ))}
      </div>
      <div className="bk-strip" aria-hidden>
        {results.map((r, i) => (
          <span key={i} className={r.hits === r.length ? 'is-perfect' : r.hits * 2 >= r.length ? 'is-ok' : 'is-poor'} style={{ '--i': i } as CSSProperties}>
            {r.length}
          </span>
        ))}
      </div>
      <p className="bk-hint muted small">Tap the pads or press 1–{pads}. Only the rhythm counts, so start whenever you like.</p>
    </div>
  );
}
