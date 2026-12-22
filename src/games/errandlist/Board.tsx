import type { CSSProperties } from 'react';
import type { SpeechStatus } from '../listenback/speech';
import { itemName, type ErrandSummary, type Item, type RoundResult } from './engine';
import { ItemGlyph } from './Glyphs';

export type Phase = 'idle' | 'listen' | 'answer' | 'feedback' | 'done';

interface Props {
  phase: Phase;
  round: number;
  rounds: number;
  shelf: readonly Item[];
  errands: readonly number[];
  text: string;
  /** Show the instruction as text (text mode, or voice mode with no voice). */
  asText: boolean;
  voice: SpeechStatus;
  wantVoice: boolean;
  given: readonly number[];
  results: readonly RoundResult[];
  summary: ErrandSummary | null;
  onItem: (i: number) => void;
  onUndo: () => void;
}

export function Board({ phase, round, rounds, shelf, errands, text, asText, voice, wantVoice, given, results, summary, onItem, onUndo }: Props) {
  const won = phase === 'done';
  const len = errands.length;
  const fb = phase === 'feedback' || won;
  const last = results[results.length - 1];
  const cols = shelf.length === 12 ? 4 : 3;
  let caption;
  if (phase === 'idle') caption = wantVoice && voice === 'checking' ? 'Getting the voice ready…' : `Press Start. ${asText ? 'Read' : 'Listen to'} the errands, then tap the items in that order.`;
  else if (phase === 'listen') caption = asText ? 'Read and remember…' : 'Listen…';
  else if (phase === 'answer') caption = `Tap the items in order (${given.length} / ${len}).`;
  else if (phase === 'feedback' && last) caption = last.right === len ? <span className="el-ok">All {len} steps right</span> : <span className="el-bad">{last.right} of {len} steps right</span>;
  else if (won && summary) caption = <span className="el-ok">{summary.right} of {summary.steps} steps · {summary.perfect} lists perfect</span>;

  return (
    <div className={`el-board${won ? ' is-won' : ''}`}>
      <div className="el-top">
        <span className="el-chip">List {Math.min(round, rounds)} / {rounds}</span>
        <span className="el-chip">{len} errands</span>
      </div>
      {phase === 'idle' && wantVoice && voice !== 'none' && (
        <p className="el-note" role="note">
          🔊 <strong>Turn your sound on.</strong> The errands are spoken once.
        </p>
      )}
      {wantVoice && voice === 'none' && phase !== 'idle' && (
        <p className="el-note is-warn" role="status">
          No speech voice in this browser, so the errands are shown as text instead.
        </p>
      )}
      <div className={`el-order${phase === 'listen' ? ' is-on' : ''}`}>
        {phase === 'listen' ? (
          asText ? (
            <p className="el-text">{text}</p>
          ) : (
            <span className="el-wave" aria-label="Listen">
              <span />
              <span />
              <span />
              <span />
            </span>
          )
        ) : phase === 'idle' ? (
          <span className="muted small">The errands {asText ? 'show' : 'are spoken'} here.</span>
        ) : (
          <div className="el-basket" aria-label="Your picks">
            {errands.map((e, i) => {
              const g = given[i];
              const cls = fb ? (g === e ? ' is-right' : ' is-wrong') : g != null ? ' is-filled' : '';
              return (
                <span key={i} className={`el-pick${cls}`} title={g != null ? itemName(shelf[g]) : undefined}>
                  <span className="el-step">{i + 1}</span>
                  {g != null && <ItemGlyph item={shelf[g]} />}
                  {fb && g !== e && <small>{itemName(shelf[e])}</small>}
                </span>
              );
            })}
          </div>
        )}
      </div>
      {fb && <p className="el-said small muted">“{text}”</p>}
      <div className="el-shelf" role="group" aria-label="Shelf" style={{ '--cols': cols } as CSSProperties}>
        {shelf.map((it, i) => {
          const taken = phase === 'answer' && given.includes(i);
          return (
            <button
              key={i}
              type="button"
              className={`el-item${taken ? ' is-taken' : ''}`}
              disabled={phase !== 'answer' || taken}
              aria-label={itemName(it)}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                onItem(i);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onItem(i);
                }
              }}
            >
              <ItemGlyph item={it} />
            </button>
          );
        })}
      </div>
      <p className="el-caption" aria-live="polite">{caption}</p>
      {phase === 'answer' && (
        <button type="button" className="btn" disabled={!given.length} onClick={onUndo}>
          Undo (Backspace)
        </button>
      )}
      <div className="el-strip" aria-hidden>
        {results.map((x, i) => (
          <span key={i} className={x.right === x.length ? 'is-perfect' : x.right * 2 >= x.length ? 'is-some' : 'is-low'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
