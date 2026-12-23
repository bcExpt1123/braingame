import type { CSSProperties } from 'react';
import type { SpeechStatus } from '../listenback/speech';
import type { ChainSummary, RoundResult, Syllable } from './engine';

export type Phase = 'idle' | 'listen' | 'answer' | 'feedback' | 'done';

interface Props {
  phase: Phase;
  round: number;
  rounds: number;
  pool: readonly Syllable[];
  series: readonly number[];
  /** Syllables heard so far in the series. */
  heard: number;
  /** Key that changes with every spoken syllable. */
  beat: number;
  given: readonly number[];
  voice: SpeechStatus;
  results: readonly RoundResult[];
  summary: ChainSummary | null;
  onCard: (i: number) => void;
  onUndo: () => void;
}

export function Board({ phase, round, rounds, pool, series, heard, beat, given, voice, results, summary, onCard, onUndo }: Props) {
  const won = phase === 'done';
  const len = series.length;
  const noVoice = voice === 'none';
  const last = results[results.length - 1];
  let caption;
  if (phase === 'idle') caption = voice === 'checking' ? 'Getting the voice ready…' : `Press Start and listen: ${len} syllables, then tap them in the same order.`;
  else if (phase === 'listen') caption = noVoice ? 'Watch the syllables…' : 'Listen…';
  else if (phase === 'answer') caption = `Tap the syllables in order (${given.length} / ${len}).`;
  else if (phase === 'feedback' && last)
    caption = last.right === len ? <span className="sc-ok">All {len} in order{len < 10 ? ' · next series is longer' : ''}</span> : <span className="sc-bad">{last.right} of {len} in the right place</span>;
  else if (won && summary) caption = <span className="sc-ok">{summary.right} of {summary.items} syllables · longest series {summary.span || '—'}</span>;

  return (
    <div className={`sc-board${won ? ' is-won' : ''}`}>
      <div className="sc-top">
        <span className="sc-chip">Series {Math.min(round, rounds)} / {rounds}</span>
        <span className="sc-chip">{len} syllables</span>
      </div>
      {phase === 'idle' && !noVoice && (
        <p className="sc-note" role="note">
          🔊 <strong>Turn your sound on.</strong> The syllables are spoken by your browser's voice.
        </p>
      )}
      {noVoice && phase !== 'idle' && (
        <p className="sc-note is-warn" role="status">
          No speech voice in this browser, so the syllables are shown one by one instead.
        </p>
      )}
      <div className={`sc-ear${phase === 'listen' ? ' is-on' : ''}`} aria-live="off">
        {phase === 'listen' && noVoice && heard > 0 ? (
          <span className="sc-shown" key={beat}>
            {pool[series[heard - 1]].text}
          </span>
        ) : phase === 'listen' ? (
          <span className="sc-wave" key={beat}>
            <span />
            <span />
            <span />
          </span>
        ) : (
          <div className="sc-answer" aria-label="Your series">
            {series.map((s, i) => {
              const g = given[i];
              const fb = phase === 'feedback' || won;
              const cls = fb ? (g === s ? ' is-right' : ' is-wrong') : g != null ? ' is-filled' : '';
              return (
                <span key={i} className={`sc-slot${cls}`}>
                  {g != null ? pool[g].text : ''}
                  {fb && g !== s && <small>{pool[s].text}</small>}
                </span>
              );
            })}
          </div>
        )}
      </div>
      {phase === 'listen' && (
        <div className="sc-dots" aria-hidden>
          {series.map((_, i) => (
            <span key={i} className={i < heard ? 'is-on' : ''} />
          ))}
        </div>
      )}
      <div className="sc-cards" role="group" aria-label="Syllable cards" style={{ '--cols': pool.length > 6 ? 4 : 3 } as CSSProperties}>
        {pool.map((s, i) => (
          <button
            key={s.text}
            type="button"
            className="sc-card"
            disabled={phase !== 'answer'}
            aria-label={`${s.text} (key ${i + 1})`}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.preventDefault();
              onCard(i);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onCard(i);
              }
            }}
          >
            {s.text}
            <span className="sc-key">{i + 1}</span>
          </button>
        ))}
      </div>
      <p className="sc-caption" aria-live="polite">{caption}</p>
      {phase === 'answer' && (
        <button type="button" className="btn" disabled={!given.length} onClick={onUndo}>
          Undo (Backspace)
        </button>
      )}
      <div className="sc-strip" aria-hidden>
        {results.map((x, i) => (
          <span key={i} className={x.right === x.length ? 'is-perfect' : x.right * 2 >= x.length ? 'is-some' : 'is-low'} style={{ '--i': i, '--h': `${6 + x.length * 2.5}px` } as CSSProperties} title={`${x.right}/${x.length}`} />
        ))}
      </div>
    </div>
  );
}
