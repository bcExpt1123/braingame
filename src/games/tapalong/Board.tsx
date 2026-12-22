import type { CSSProperties } from 'react';
import { SCALE, type Judgement, type Note, type RoundResult, type TapSummary } from './engine';

export type Phase = 'idle' | 'countin' | 'play' | 'turn' | 'result' | 'done';

interface Props {
  phase: Phase;
  round: number;
  rounds: number;
  melody: readonly Note[];
  /** Notes heard so far in the playback (or tapped in your turn). */
  shown: number;
  /** Key for the key's pulse; changes on every note or tap. */
  pulse: number;
  beat: number;
  judgement: Judgement | null;
  results: readonly RoundResult[];
  summary: TapSummary | null;
  noSound: boolean;
  onTap: () => void;
}

/**
 * The melody as dots, evenly spaced so the rhythm is only heard, never seen: pitch up, one dot per note.
 * During the playback a dot appears as its note sounds; in your turn the dots fill as you tap.
 */
function Melody({ melody, shown, phase }: { melody: readonly Note[]; shown: number; phase: Phase }) {
  const n = melody.length;
  const x = (i: number) => 14 + (n > 1 ? (i / (n - 1)) * 212 : 106);
  const y = (p: number) => 34 - (p / (SCALE.length - 1)) * 26;
  if (phase === 'idle' || phase === 'countin') return <svg className="ta-melody" viewBox="0 0 240 40" aria-hidden />;
  return (
    <svg className="ta-melody" viewBox="0 0 240 40" aria-hidden>
      <line x1="4" y1="38" x2="236" y2="38" className="ta-ground" />
      {melody.map((note, i) => {
        const on = i < shown;
        if (phase === 'play' && !on) return null;
        const now = i === shown - 1;
        return <circle key={i} cx={x(i)} cy={phase === 'turn' ? 21 : y(note.pitch)} r={now ? 2.6 : 2} className={`ta-dot${on ? ' is-on' : ''}${now ? ' is-now' : ''}`} />;
      })}
    </svg>
  );
}

/** Notes due on top, your taps below, on one time line (each tap aligned from the first). */
function Timeline({ j }: { j: Judgement }) {
  const end = Math.max(1, ...j.notes.map((n) => Math.max(n.t, n.tapT ?? 0)));
  const x = (t: number) => 4 + (t / end) * 92;
  return (
    <svg className="ta-timeline" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden>
      <line x1="2" y1="6" x2="98" y2="6" className="ta-tl-line" />
      <line x1="2" y1="18" x2="98" y2="18" className="ta-tl-line" />
      {j.notes.map((n, i) => (
        <g key={i}>
          {n.tapT != null && <line x1={x(n.t)} y1="6" x2={x(n.tapT)} y2="18" className={n.hit ? 'ta-tl-link is-hit' : 'ta-tl-link is-miss'} />}
          <rect x={x(n.t) - 1.1} y="3" width="2.2" height="6" rx="0.6" className="ta-tl-note" />
          {n.tapT != null && <rect x={x(n.tapT) - 1.1} y="15" width="2.2" height="6" rx="0.6" className={n.hit ? 'ta-tl-tap' : 'ta-tl-tap is-miss'} />}
        </g>
      ))}
    </svg>
  );
}

export function Board({ phase, round, rounds, melody, shown, pulse, beat, judgement, results, summary, noSound, onTap }: Props) {
  const won = phase === 'done';
  const len = melody.length;
  let caption;
  if (phase === 'idle') caption = <>Press <strong>Start</strong>, listen to the melody, then tap its rhythm back on the big key.</>;
  else if (phase === 'countin') caption = <span className="ta-big">{beat > 0 ? `${3 - beat}…` : 'Listen'}</span>;
  else if (phase === 'play') caption = <span className="ta-big">Listen</span>;
  else if (phase === 'turn') caption = <span className="ta-big is-turn">Your turn · {shown} / {len}</span>;
  else if (phase === 'result' && judgement)
    caption = (
      <span className={judgement.hits === len ? 'ta-verdict is-good' : 'ta-verdict'}>
        {judgement.hits} / {len} in rhythm{judgement.hits > 1 ? ` · ±${judgement.medianErrMs} ms` : ''} · +{judgement.points}
        {judgement.hits === len && len < 12 ? ' · next one is longer' : ''}
      </span>
    );
  else if (won && summary)
    caption = (
      <span className="ta-verdict is-good">
        {summary.hits} of {summary.notes} notes · longest perfect melody {summary.longestPerfect || '—'}
      </span>
    );

  return (
    <div className={`ta-board${won ? ' is-won' : ''}`}>
      <div className="ta-top">
        <span className="ta-chip">Melody {Math.min(round, rounds)} / {rounds}</span>
        <span className="ta-chip">{len} notes</span>
      </div>
      {phase === 'idle' && (
        <p className="ta-sound" role="note">
          🔊 <strong>Turn your sound on.</strong> The melody is only played, never shown.
        </p>
      )}
      {noSound && (
        <p className="ta-sound is-error" role="alert">
          This browser can't play sound (no Web Audio), so the melody can't be heard. Try another browser.
        </p>
      )}
      <div className="ta-panel">{phase === 'result' && judgement ? <Timeline j={judgement} /> : <Melody melody={melody} shown={phase === 'idle' ? 0 : shown} phase={phase} />}</div>
      <button
        type="button"
        className={`ta-key${phase === 'turn' ? ' is-live' : ''}`}
        disabled={phase !== 'turn'}
        aria-label="Tap (Space or J)"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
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
        <span className="ta-key-face" key={pulse}>
          {won ? '✓' : 'TAP'}
        </span>
      </button>
      <p className="ta-caption" aria-live="polite">{caption}</p>
      <div className="ta-strip" aria-hidden>
        {results.map((x, i) => (
          <span key={i} className={x.hits === x.length ? 'is-perfect' : x.hits * 2 >= x.length ? 'is-some' : 'is-low'} style={{ '--i': i, '--h': `${6 + x.length * 2}px` } as CSSProperties} title={`${x.hits}/${x.length}`} />
        ))}
      </div>
      <p className="ta-hint muted small">Tap the key, or press Space or J. Only the rhythm counts, not the pitch.</p>
    </div>
  );
}
